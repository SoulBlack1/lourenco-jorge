#!/usr/bin/env bash
# Prova que o backup abre e volta inteiro: restaura num Postgres vazio e descartável e confere o conteúdo.
#   BACKUP_SENHA                senha do arquivo
#   PGHOST, PGPORT, PGUSER      Postgres descartável (NUNCA o do Supabase)
#   uso: testar_restauracao.sh <arquivo.tar.gpg>
set -euo pipefail
: "${BACKUP_SENHA:?defina BACKUP_SENHA}" "${PGHOST:?defina PGHOST}"
case "$PGHOST" in *supabase*) echo "use um Postgres descartável, não o Supabase" >&2; exit 1 ;; esac
ARQUIVO=${1:?informe o arquivo}
AQUI=$(cd "$(dirname "$0")" && pwd)
BANCO=lj_teste_restauracao
umask 077
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"; psql -d postgres -qc "drop database if exists $BANCO"' EXIT
gpg --batch --quiet --decrypt --pinentry-mode loopback --passphrase-fd 3 "$ARQUIVO" 3<<<"$BACKUP_SENHA" | tar -C "$TMP" -xf -
psql -d postgres -v ON_ERROR_STOP=1 -qc "drop database if exists $BANCO" -c "create database $BANCO"
sql() { psql -d "$BANCO" -v ON_ERROR_STOP=1 -qAt "$@"; }
sql -f "$AQUI/../testes/00_simular_supabase.sql"
sql -c "create extension btree_gist with schema extensions" -c "drop schema public cascade"
sql -c "\copy auth.users (id, email, raw_user_meta_data) from '$TMP/usuarios.csv' csv"
pg_restore -d "$BANCO" --no-owner --exit-on-error "$TMP/dados.dump"
# Confere o que importa: tudo ligado, regras de acesso ligadas, consultas do app respondendo.
sql <<'SQL'
do $$ begin
  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity) then
    raise exception 'há tabela sem RLS depois de restaurar';
  end if;
  if exists (select 1 from public.avaliacoes where internacao_id is null) then raise exception 'avaliação sem internação'; end if;
  if (select coalesce(sum(avaliacoes), 0) from public.resumo_pacientes)
     <> (select count(*) from public.avaliacoes a where not exists (select 1 from public.anulacoes n where n.avaliacao_id = a.id)) then
    raise exception 'o resumo não bate com as avaliações';
  end if;
end $$;
select 'pacientes=' || (select count(*) from public.pacientes) || ' internacoes=' || (select count(*) from public.internacoes)
  || ' avaliacoes=' || (select count(*) from public.avaliacoes) || ' anulacoes=' || (select count(*) from public.anulacoes)
  || ' ultima_gravacao=' || coalesce((select max(criado_em)::text from public.avaliacoes), 'nenhuma');
SQL
echo "ok: backup restaurado e conferido"
