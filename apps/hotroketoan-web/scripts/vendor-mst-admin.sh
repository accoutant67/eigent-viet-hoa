#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
rev=9a89430af417136569bd89010806bb3ebf024041
curl -fsSL "https://raw.githubusercontent.com/Dorabot-io/sap-nhap-2025/$rev/data/tat-ca.csv" -o "$tmp/original.csv"
printf '%s\n' '605de0056380ecf0da0916f7413680c38a0eac9cea3f7406fd2429e391baf2d5  original.csv' | (cd "$tmp" && sha256sum -c -)
python scripts/mst-admin-map.py "$tmp/original.csv" dist/mst-admin-map.js
