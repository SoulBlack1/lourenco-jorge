#!/usr/bin/env bash
# Roda src/lib/integracao.test.ts: o código do app contra PostgREST + Postgres locais.
# Precisa das variáveis do psql (PGHOST, PGPORT, PGUSER) e do binário do PostgREST em $POSTGREST.
# Usa o corte padrão do Supabase, de 1.000 linhas por resposta. Nunca aponte para o banco do Supabase.
set -euo pipefail
cd "$(dirname "$0")/.."
BANCO=lj_teste_integracao
PORTA=${PORTA_API:-3999}
SEGREDO=segredo-so-para-teste-local-com-32-letras
sql() { psql -d "$BANCO" -v ON_ERROR_STOP=1 -q "$@" >/dev/null; }
psql -d postgres -v ON_ERROR_STOP=1 -qc "drop database if exists $BANCO" -c "create database $BANCO"
sql -f testes/00_simular_supabase.sql
for m in migrations/*.sql; do sql -f "$m"; done
for t in 10_regras_de_acesso 20_fase1 40_dados_integracao; do sql -f testes/$t.sql; done
PGRST_DB_URI="postgres://$PGUSER@$PGHOST:$PGPORT/$BANCO" PGRST_DB_SCHEMAS=public PGRST_DB_ANON_ROLE=anon \
  PGRST_JWT_SECRET=$SEGREDO PGRST_DB_MAX_ROWS=1000 PGRST_SERVER_PORT=$PORTA "$POSTGREST" >/tmp/postgrest.log 2>&1 &
API=$!
trap 'kill $API 2>/dev/null; wait $API 2>/dev/null; psql -d postgres -qc "drop database if exists $BANCO"' EXIT
for _ in $(seq 50); do curl -s -o /dev/null "http://127.0.0.1:$PORTA/" && break; sleep 0.2; done
token() {
  node -e 'const c=require("crypto"),b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
    const t=b({alg:"HS256",typ:"JWT"})+"."+b({role:"authenticated",sub:process.argv[1],aal:process.argv[3]||"aal1",exp:Math.floor(Date.now()/1000)+3600});
    console.log(t+"."+c.createHmac("sha256",process.argv[2]).update(t).digest("base64url"))' "00000000-0000-0000-0000-0000000000$1" "$SEGREDO" "${2:-}"
}
export LJ_API_TESTE="http://127.0.0.1:$PORTA" LJ_TOKEN_CAIO=$(token c1) LJ_TOKEN_DORA=$(token d1) LJ_TOKEN_EVA=$(token e1 aal2)
cd .. && npx vitest run src/lib/integracao.test.ts
