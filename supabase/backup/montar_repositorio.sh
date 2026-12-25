#!/usr/bin/env bash
# Monta, numa pasta nova, o conteúdo do repositório PRIVADO de backup. Uso: montar_repositorio.sh <pasta>
set -euo pipefail
AQUI=$(cd "$(dirname "$0")" && pwd)
PASTA=${1:?informe a pasta}
mkdir -p "$PASTA/.github/workflows" "$PASTA/supabase/backup" "$PASTA/supabase/testes"
sed '1,/^# Segredos/{/^# Segredos/!d}' "$AQUI/backup.yml.modelo" > "$PASTA/.github/workflows/backup.yml"
cp "$AQUI/fazer_backup.sh" "$AQUI/testar_restauracao.sh" "$PASTA/supabase/backup/"
cp "$AQUI/../testes/00_simular_supabase.sql" "$PASTA/supabase/testes/"
cp "$AQUI/LEIA-ME-repositorio.md" "$PASTA/README.md"
printf '*.gpg\n*.dump\n*.tar\n*.csv\ncopia/\n' > "$PASTA/.gitignore"
