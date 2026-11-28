#!/usr/bin/env bash
# Applies supabase/migrations/*.sql to a throwaway local Postgres (with Supabase stubs)
# and runs the RLS smoke test. Needs postgres binaries (initdb, pg_ctl) on PATH or in
# /usr/lib/postgresql/*/bin. Not part of `npm test` because CI may lack Postgres.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PGBIN="$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true)"
export PATH="${PGBIN:+$PGBIN:}$PATH"
TMP="$(mktemp -d)"
RUN_AS=()
if [ "$(id -u)" = "0" ]; then chown postgres "$TMP"; RUN_AS=(sudo -u postgres env "PATH=$PATH"); fi
"${RUN_AS[@]}" initdb -D "$TMP/data" -A trust -U postgres >/dev/null
"${RUN_AS[@]}" pg_ctl -D "$TMP/data" -o "-k $TMP -p 54329 -c listen_addresses=''" -l "$TMP/log" start >/dev/null
trap '"${RUN_AS[@]}" pg_ctl -D "$TMP/data" stop >/dev/null 2>&1 || true; rm -rf "$TMP"' EXIT
PSQL=(psql -h "$TMP" -p 54329 -U postgres -d postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -f "$ROOT/supabase/tests/supabase_stubs.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do echo "applying $(basename "$f")"; "${PSQL[@]}" -f "$f"; done
"${PSQL[@]}" -f "$ROOT/supabase/tests/rls_smoke.sql"
