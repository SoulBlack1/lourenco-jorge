#!/usr/bin/env bash
# Copia o banco do app para um arquivo cifrado (AES-256, gpg). Precisa de pg_dump com versão >= a do servidor (17).
#   BANCO_URL        endereço do Session pooler (Supabase: Connect > Session pooler), com a senha do banco
#   BACKUP_SENHA     senha do arquivo; guarde num gerenciador de senhas. Sem ela, o backup não abre.
#   uso: fazer_backup.sh <pasta de destino>
# Leva os schemas public e privado e a lista de usuários (id, e-mail, nome). Senhas de login e segredos
# do autenticador NÃO vão: depois de restaurar, cada pessoa redefine a senha e cadastra o autenticador de novo.
set -euo pipefail
: "${BANCO_URL:?defina BANCO_URL}" "${BACKUP_SENHA:?defina BACKUP_SENHA}"
[ ${#BACKUP_SENHA} -ge 16 ] || { echo "BACKUP_SENHA precisa de 16 letras ou mais" >&2; exit 1; }
DESTINO=${1:?informe a pasta de destino}
umask 077
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
pg_dump "$BANCO_URL" --format=custom --no-owner --schema=public --schema=privado --file="$TMP/dados.dump"
psql "$BANCO_URL" -v ON_ERROR_STOP=1 -qc "\copy (select id, email, raw_user_meta_data from auth.users order by id) to '$TMP/usuarios.csv' csv"
mkdir -p "$DESTINO"
ARQUIVO="$DESTINO/lourenco-jorge-$(date -u +%Y%m%dT%H%M%SZ).tar.gpg"
tar -C "$TMP" -cf - dados.dump usuarios.csv |
  gpg --batch --yes --quiet --symmetric --cipher-algo AES256 --pinentry-mode loopback --passphrase-fd 3 -o "$ARQUIVO" 3<<<"$BACKUP_SENHA"
echo "$ARQUIVO"
