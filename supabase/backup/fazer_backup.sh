#!/usr/bin/env bash
# Copia o banco do app para um arquivo cifrado (AES-256, gpg). Só lê o banco.
# Precisa de psql e pg_dump com versão >= a do servidor (17).
#   BANCO_URL        endereço do Session pooler (Supabase: Connect > Session pooler), com a senha do banco
#   BACKUP_SENHA     senha do arquivo; guarde num gerenciador de senhas. Sem ela, o backup não abre.
#   uso: fazer_backup.sh <pasta de destino>
# Leva os schemas public e privado, a lista de usuários (id, e-mail, nome), os gatilhos de auth.users e a contagem
# de linhas de cada tabela, tudo do mesmo instante. Senhas de login e segredos do autenticador NÃO vão: depois de
# restaurar, cada pessoa redefine a senha e cadastra o autenticador de novo.
set -euo pipefail
erro() { echo "ERRO: $1" >&2; exit 1; }
[ -n "${BANCO_URL:-}" ] || erro "falta BANCO_URL (o segredo não foi criado ou está vazio)"
[ -n "${BACKUP_SENHA:-}" ] || erro "falta BACKUP_SENHA (o segredo não foi criado ou está vazio)"
[ ${#BACKUP_SENHA} -ge 16 ] || erro "BACKUP_SENHA precisa de 16 letras ou mais"
# Erros comuns ao copiar o endereço. Nunca mostre BANCO_URL: ele tem a senha.
case "$BANCO_URL" in
  *'[YOUR-PASSWORD]'* | *'[SUA-SENHA]'*) erro "BANCO_URL ainda tem [YOUR-PASSWORD]: troque pela senha do banco" ;;
  postgres://* | postgresql://*) ;;
  *) erro "BANCO_URL precisa começar com postgresql://" ;;
esac
case "$BANCO_URL" in
  *@db.*.supabase.co*) erro "BANCO_URL é o endereço direto, que o GitHub não alcança: use o do Session pooler" ;;
  *.pooler.supabase.com:6543*) erro "BANCO_URL é o do Transaction pooler (porta 6543): use o do Session pooler (porta 5432)" ;;
  *.pooler.supabase.com*) export PGSSLMODE=require ;;
esac
export PGCONNECT_TIMEOUT=30
DESTINO=${1:?informe a pasta de destino}
umask 077
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
export TMP BANCO_URL
# Uma transação só: o pg_dump usa a mesma foto do banco (snapshot) que as contagens.
psql "$BANCO_URL" -X -v ON_ERROR_STOP=1 -qAt <<SQL || erro "não consegui ler o banco (confira a senha e o endereço em BANCO_URL)"
begin transaction isolation level repeatable read read only;
select pg_export_snapshot() as foto \gset
\setenv FOTO :foto
\copy (select id, email, raw_user_meta_data from auth.users order by id) to '$TMP/usuarios.csv' csv
\o $TMP/gatilhos_auth.sql
select pg_get_triggerdef(oid) || ';' from pg_trigger where tgrelid = 'auth.users'::regclass and not tgisinternal order by tgname;
\o $TMP/contagens.csv
select format('select %L, count(*) from %I.%I', n.nspname || '.' || c.relname, n.nspname, c.relname)
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname in ('public', 'privado') and c.relkind = 'r' order by 1 \gexec
select 'auth.users', count(*) from auth.users;
\o
\! pg_dump "\$BANCO_URL" --snapshot="\$FOTO" --format=custom --no-owner --schema=public --schema=privado --file="\$TMP/dados.dump" && touch "\$TMP/pronto"
commit;
SQL
[ -e "$TMP/pronto" ] || erro "o pg_dump falhou (veja a mensagem acima)"
rm "$TMP/pronto"
mkdir -p "$DESTINO"
ARQUIVO="$DESTINO/utifast-$(date -u +%Y%m%dT%H%M%SZ).tar.gpg"
tar -C "$TMP" -cf - dados.dump usuarios.csv gatilhos_auth.sql contagens.csv |
  gpg --batch --yes --quiet --symmetric --cipher-algo AES256 --pinentry-mode loopback --passphrase-fd 3 -o "$ARQUIVO" 3<<<"$BACKUP_SENHA"
echo "$ARQUIVO"
