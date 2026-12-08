#!/bin/sh
# The verification gate: syntax-checks every JavaScript file outside reference/, checks
# JavaScript formatting (Prettier), then runs the output test (test/capture.mjs) when the gitignored
# reference/ pages exist.
#
#   scripts/check.sh            from anywhere in the repo
set -eu
cd "$(dirname "$0")/.."

find . -name '*.js' -not -path './reference/*' -not -path './.git/*' -not -path '*/node_modules/*' |
    sort |
    while read -r file; do
        echo "node --check $file"
        node --check "$file"
    done

[ -d node_modules ] || npm ci
npx prettier --check '**/*.{js,mjs}'

if [ -d reference/expected ]; then
    node test/capture.mjs
else
    echo "skipped output test: no reference/expected (record it with npm run test:update)"
fi
