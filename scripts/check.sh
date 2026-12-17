#!/bin/sh
# Workspace checks: engine syntax + quiz/link integrity. Run before every push.
set -e
cd "$(dirname "$0")/.."
for f in assets/*.js; do
  node --check "$f"
done
exec node scripts/check.mjs
