#!/usr/bin/env bash
# Prova que o backup abre e volta inteiro: restaura num Postgres vazio e descartável e confere o conteúdo.
#   BACKUP_SENHA                senha do arquivo
#   PGHOST, PGPORT, PGUSER      Postgres descartável (NUNCA o do Supabase)
#   uso: testar_restauracao.sh <arquivo.tar.gpg>
set -euo pipefail
erro() { echo "ERRO: $1" >&2; exit 1; }
: "${BACKUP_SENHA:?defina BACKUP_SENHA}" "${PGHOST:?defina PGHOST}"
case "$PGHOST" in *supabase*) erro "use um Postgres descartável, não o Supabase" ;; esac
ARQUIVO=${1:?informe o arquivo}
AQUI=$(cd "$(dirname "$0")" && pwd)
BANCO=lj_teste_restauracao
umask 077
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"; psql -d postgres -qc "set client_min_messages = error" -c "drop database if exists $BANCO"' EXIT
gpg --batch --quiet --decrypt --pinentry-mode loopback --passphrase-fd 3 -o "$TMP/backup.tar" "$ARQUIVO" 3<<<"$BACKUP_SENHA" ||
  erro "não consegui abrir o arquivo: senha errada ou arquivo danificado"
tar -C "$TMP" -xf "$TMP/backup.tar"
psql -d postgres -v ON_ERROR_STOP=1 -qc "set client_min_messages = error" -c "drop database if exists $BANCO" -c "create database $BANCO"
sql() { psql -X -d "$BANCO" -v ON_ERROR_STOP=1 -qAt "$@"; }
sql -f "$AQUI/../testes/00_simular_supabase.sql"
# Papéis que o Supabase tem e o Postgres comum não: o backup traz permissões para eles.
sql <<'SQL'
do $$ begin create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;
do $$ begin create role supabase_admin nologin superuser; exception when duplicate_object then null; end $$;
create extension btree_gist with schema extensions;
drop schema public cascade;
SQL
sql -c "\copy auth.users (id, email, raw_user_meta_data) from '$TMP/usuarios.csv' csv"
pg_restore -d "$BANCO" --no-owner --exit-on-error "$TMP/dados.dump"
sql -f "$TMP/gatilhos_auth.sql"
# Confere o que importa: todas as linhas de todas as tabelas, regras de acesso ligadas, consultas do app respondendo.
sql <<SQL
create temp table esperado (tabela text primary key, linhas bigint not null);
\copy esperado from '$TMP/contagens.csv' with (format csv, delimiter '|')
create temp table voltou (tabela text primary key, linhas bigint not null);
select format('insert into voltou select %L, count(*) from %I.%I', n.nspname || '.' || c.relname, n.nspname, c.relname)
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where (n.nspname in ('public', 'privado') and c.relkind = 'r') or c.oid = 'auth.users'::regclass \gexec
do \$\$ declare diferencas text; begin
  if not exists (select 1 from esperado where tabela = 'public.avaliacoes') then raise exception 'o backup não traz a tabela de avaliações'; end if;
  select string_agg(format('%s: %s no banco, %s no backup', tabela, coalesce(e.linhas::text, 'não existia'), coalesce(v.linhas::text, 'sumiu')), '; ')
    into diferencas from esperado e full join voltou v using (tabela) where e.linhas is distinct from v.linhas;
  if diferencas is not null then raise exception 'o backup não bate com o banco: %', diferencas; end if;
  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity) then
    raise exception 'há tabela sem RLS depois de restaurar';
  end if;
  if not exists (select 1 from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal) then
    raise exception 'faltou o gatilho que cria o cadastro de quem entra';
  end if;
  if exists (select 1 from public.avaliacoes where internacao_id is null) then raise exception 'avaliação sem internação'; end if;
  if (select coalesce(sum(avaliacoes), 0) from public.resumo_pacientes)
     <> (select count(*) from public.avaliacoes a where not exists (select 1 from public.anulacoes n where n.avaliacao_id = a.id)) then
    raise exception 'o resumo não bate com as avaliações';
  end if;
end \$\$;
select tabela || ': ' || linhas from esperado order by tabela;
SQL
echo "ok: backup restaurado e conferido"
