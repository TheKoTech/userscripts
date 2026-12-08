#!/bin/sh
# The verification gate: syntax-checks every JavaScript file outside reference/.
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
