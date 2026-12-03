#!/usr/bin/env bash
# Rebuild checked-in Site deployment assets from pinned public upstream releases.
# Run from any directory. This script does not execute dependency installers.
set -euo pipefail
root="$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
out="$work/vendor"
mkdir -p "$out"/{cmaps,standard_fonts}
get() {
  local url="$1" digest="$2" file="$3"
  curl -LfSs --retry 2 --max-time 120 "$url" -o "$work/$file"
  printf '%s  %s\n' "$digest" "$work/$file" | sha256sum -c --status
}
exp() {
  local file="$1" entry="$2" dest="$3"
  tar -xOzf "$work/$file" "$entry" > "$out/$dest"
}
get 'https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-5.6.205.tgz' e196561c11faacf04e224e177b5d792619136cec5bd2274d8c743e577239ebc7 pdf.tgz
get 'https://registry.npmjs.org/tesseract.js/-/tesseract.js-7.0.0.tgz' 9a93bf51c3387f945d10a24bf8b3a4bf2e45c7c7161b8242aafbaf9d3c4b606a tess.tgz
get 'https://registry.npmjs.org/tesseract.js-core/-/tesseract.js-core-7.0.0.tgz' ba584355515eaff877552022853c0e71f2cb70466e759d1d6940484929718ee0 core.tgz
get 'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/vie.traineddata' 79df64caf7bcfb2a27df5042ecb6121e196eada34da774956995747636d5bfa1 vie.traineddata
get 'https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/4.1.0/eng.traineddata' 7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2 eng.traineddata
for file in pdf.min.mjs pdf.worker.min.mjs; do exp pdf.tgz "package/legacy/build/$file" "$file"; done
exp pdf.tgz package/LICENSE LICENSE-PDFJS.txt
# These two trees are document rendering support data, not executable.
while IFS= read -r entry; do
  case "$entry" in
    package/cmaps/[a-zA-Z0-9_-]*.bcmap|package/cmaps/LICENSE|package/standard_fonts/[a-zA-Z0-9_-]*.pfb|package/standard_fonts/[a-zA-Z0-9_-]*.ttf|package/standard_fonts/LICENSE*)
      dest="${entry#package/}"
      [[ "$dest" != *..* && "${dest#*/}" != */* ]]
      exp pdf.tgz "$entry" "$dest"
      ;;
  esac
done < <(tar -tzf "$work/pdf.tgz")
for file in tesseract.min.js worker.min.js tesseract.min.js.LICENSE.txt worker.min.js.LICENSE.txt; do exp tess.tgz "package/dist/$file" "$file"; done
exp tess.tgz package/LICENSE.md LICENSE-TESSERACT-JS.txt
for file in tesseract-core-lstm.js tesseract-core-lstm.wasm; do exp core.tgz "package/$file" "$file"; done
exp core.tgz package/LICENSE LICENSE-TESSERACT-CORE.txt
cp "$out/LICENSE-TESSERACT-CORE.txt" "$out/LICENSE-TESSDATA-APACHE-2.txt"
for lang in vie eng; do gzip -n -9c "$work/$lang.traineddata" > "$out/$lang.traineddata.gz"; done
dest="$root/dist/template-reading-vendor"
mkdir -p "$dest"
cp -R "$out/." "$dest/"
find "$dest" -type f -exec chmod 644 {} +
printf 'Installed verified local assets in %s\n' "$dest"
