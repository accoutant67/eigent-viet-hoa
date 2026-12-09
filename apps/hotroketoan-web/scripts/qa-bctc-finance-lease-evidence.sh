#!/bin/sh
set -eu
[ "$#" -eq 1 ] || { echo "Usage: $0 /path/to/trusted-HTKK/_33_b01a_dnn_bctc_232.xls" >&2; exit 64; }
ROOT=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT HUP INT TERM
XLSX="$ROOT/dist/mst-vendor/xlsx.full.min.js"
export XLSX
node "$ROOT/scripts/bctc-finance-lease-native-fixture.cjs" "$XLSX" "$1" "$D"
DATA="$D" CORE="$ROOT/dist/bctc-readiness.js" PATCHED=1 node --test "$ROOT/scripts/qa-bctc-finance-lease-evidence.cjs"
