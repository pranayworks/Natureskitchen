#!/usr/bin/env bash
# Usage: PGURL="host=/tmp/pgtest port=5499 user=postgres" tests/run-db-tests.sh
# Expects a fresh database loaded with supabase-stubs.sql, schema.sql and migrations/*.sql.
set -euo pipefail
cd "$(dirname "$0")"
psql "$PGURL" -q -f db-scam-setup.sql >/dev/null
# 30 payments at the same moment, each in its own connection
for i in $(seq 1 30); do
  id=$(printf '00000000-0000-0000-0000-%012d' "$i")
  psql "$PGURL" -qAt -c "set role service_role; select public.mark_order_paid('$id','test','T$i');" >/dev/null &
done
wait
psql "$PGURL" -q -f db-scam-checks.sql 2>&1 | grep -E "^(PASS|FAIL)|ERROR" | sed 's/^psql:.*ERROR:/ERROR (expected for "cannot" checks):/'
