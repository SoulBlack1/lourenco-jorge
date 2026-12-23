#!/usr/bin/env bash
# Aplica as migrations num Postgres local vazio e roda os testes de acesso.
# Usa as variáveis padrão do psql (PGHOST, PGPORT, PGUSER). Ex.:
#   PGHOST=localhost PGUSER=postgres supabase/testes/rodar.sh
# Cria e apaga o banco descartável "lj_teste_migrations". Nunca aponte para o banco do Supabase.
set -euo pipefail
cd "$(dirname "$0")/.."
BANCO=lj_teste_migrations
ULTIMA_ANTES_DA_FASE1=20261221222551
sql() { psql -d "$BANCO" -v ON_ERROR_STOP=1 -q "$@"; }
novo_banco() {
  psql -d postgres -v ON_ERROR_STOP=1 -qc "drop database if exists $BANCO" -c "create database $BANCO"
  sql -f testes/00_simular_supabase.sql
}

# 1. Banco novo com todas as migrations: regras de acesso.
novo_banco
for m in migrations/*.sql; do
  # Guarda o painel anterior, para provar que o novo dá o mesmo resultado.
  if [[ "$m" == *_painel_rapido.sql ]]; then sql -f testes/33_guardar_painel_antigo.sql; fi
  sql -f "$m"
done
sql -f testes/10_regras_de_acesso.sql
sql -f testes/20_fase1.sql
sql -f testes/34_painel_rapido.sql
sql -f testes/25_sugestoes.sql
sql -f testes/26_fichas_plantao.sql
sql -f testes/27_faixas_e_exportacao.sql
sql -f testes/28_equipe.sql
sql -f testes/29_ficha_atual.sql
sql -f testes/35_edicoes_escala.sql
sql -f testes/36_desfechos.sql
sql -f testes/90_varredura.sql

# 2. Banco com dados anteriores à fase 1: nada pode se perder. Depois, a etapa 2 (colunas antigas).
novo_banco
for m in migrations/*.sql; do
  sql -f "$m"
  if [[ "$(basename "$m")" == ${ULTIMA_ANTES_DA_FASE1}_* ]]; then sql -f testes/30_dados_antigos.sql; fi
done
sql -f testes/31_migracao_dos_dados.sql
if [[ -f pendentes/etapa2_remover_colunas_antigas.sql ]]; then
  sql -f pendentes/etapa2_remover_colunas_antigas.sql
  sql -f testes/32_etapa2.sql
fi

psql -d postgres -qc "drop database $BANCO"
