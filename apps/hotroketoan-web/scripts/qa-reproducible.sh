#!/usr/bin/env bash
# Run the web tests in an isolated app root, not under the upstream monorepo's module settings.
set -eu
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
if [[ $# != 2 ]]; then
  printf '%s\n' 'Usage: bash scripts/qa-reproducible.sh VENDORED_DIST_DIR NEW_REPORT_DIRECTORY' >&2
  exit 64
fi
assets="$(cd -- "$1" && pwd)"
report="$(realpath -m -- "$2")"
if [[ -e "$report" ]]; then
  printf '%s\n' 'Choose a new report directory so prior evidence is not overwritten.' >&2
  exit 64
fi
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p -- "$report"
(
  cd -- "$assets"
  printf '%s\n' \
    'cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41  mst-vendor/xlsx.full.min.js' \
    '4d2a38ac35cda06a555c84074a819d413339cd3691b822cae50f8f322fe01f64  mst-vendor/LICENSE' \
    'aae9e732a9e9df15f616f559ef0f0116f606bf63ffe93dfe602c1f87cf5e7a28  mst-admin-map.js' | sha256sum -c -
) >"$report/vendor.log" 2>&1 || {
  cat "$report/vendor.log" >&2
  printf '%s\n' 'Missing or different pinned web assets; tests did not run.' >&2
  exit 65
}
echo '{"type":"commonjs","private":true}' > "$tmp/package.json"
cp -a -- "$root"/{dist,docs,tests,scripts} "$tmp/"
mkdir -p -- "$tmp/dist/mst-vendor"
# Copy only the three approved dependencies; never scan or copy any input book.
cp -- "$assets/mst-vendor/xlsx.full.min.js" "$assets/mst-vendor/LICENSE" "$tmp/dist/mst-vendor/"
cp -- "$assets/mst-admin-map.js" "$tmp/dist/"
cd -- "$tmp"
date -u +%FT%TZ >"$report/run.log"
node --version >>"$report/run.log"
tests=0; matrix=0
node --test --test-reporter=tap tests/*.test.cjs >"$report/tests.tap" 2>&1 || tests=$?
node scripts/qa-38.cjs --verify >"$report/matrix.log" 2>&1 || matrix=$?
printf 'test_exit=%s\nmatrix_exit=%s\n' "$tests" "$matrix" >> "$report/run.log"
printf '%s\n' "Evidence saved in $report (neither HTKK import nor deployment)."
if (( tests != 0 || matrix != 0 )); then exit 1; fi
