#!/usr/bin/env bash
# Aplica as migrations num Postgres local vazio e roda os testes de acesso.
# Usa as variáveis padrão do psql (PGHOST, PGPORT, PGUSER). Ex.:
#   PGHOST=localhost PGUSER=postgres supabase/testes/rodar.sh
# Cria e apaga o banco descartável "lj_teste_migrations". Nunca aponte para o banco do Supabase.
set -euo pipefail
cd "$(dirname "$0")/.."
BANCO=lj_teste_migrations
psql -d postgres -v ON_ERROR_STOP=1 -qc "drop database if exists $BANCO" -c "create database $BANCO"
psql -d "$BANCO" -v ON_ERROR_STOP=1 -q -f testes/00_simular_supabase.sql
for m in migrations/*.sql; do psql -d "$BANCO" -v ON_ERROR_STOP=1 -q -f "$m"; done
psql -d "$BANCO" -v ON_ERROR_STOP=1 -q -f testes/10_regras_de_acesso.sql
psql -d postgres -qc "drop database $BANCO"
