#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
out=dist/mst-vendor
tmp=$(mktemp -d);trap 'rm -rf "$tmp"' EXIT
base=https://cdn.sheetjs.com/xlsx-0.20.3/package
curl --fail --silent --show-error --location "$base/dist/xlsx.full.min.js" -o "$tmp/xlsx.full.min.js"
curl --fail --silent --show-error --location "$base/LICENSE" -o "$tmp/LICENSE"
printf '%s\n' 'cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41  xlsx.full.min.js' '4d2a38ac35cda06a555c84074a819d413339cd3691b822cae50f8f322fe01f64  LICENSE' | (cd "$tmp" && sha256sum -c -)
mkdir -p "$out"; cp "$tmp/xlsx.full.min.js" "$tmp/LICENSE" "$out/"
