#!/bin/sh
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
: "${1:?expected HTKK 5.8.6 _33_b01a_dnn_bctc_232.xls blank template path}"
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT HUP INT TERM
node "$here/bctc-fixed-asset-evidence-fixture.cjs" "$here/../dist/mst-vendor/xlsx.full.min.js" "$1" "$d"
DATA="$d" PATCHED=1 node --test "$here/qa-bctc-fixed-asset-evidence.cjs"
