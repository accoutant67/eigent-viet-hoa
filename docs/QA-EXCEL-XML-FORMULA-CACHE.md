# Generic Excel → XML: do not fabricate a formula cache

Independent source fixture reopened by openpyxl (data_only): C2 lacks a cached value because its value element is empty, G2 lacks the element altogether. D2 actually caches numeric zero, E2 negative 9 with parentheses, F2 an Excel division error, H2 text "0" and I2 false. All values are private synthetic examples.

In the baseline, SheetJS 0.20.3 exposes the uncached formulas as t=z with placeholder v=0. The converter mistakenly treated the parser placeholder as a persisted result. Real Chromium download and Python ElementTree reopened both C2 and G2 as cached=true with value 0. This reproduced on the immediate parent draft stage, not the preserved public deployment snapshot. The same Chromium round trip against the preserved snapshot passes, and the snapshot already contains the same blank-type guard. This patch restores the draft merge before a future release; it needs no production deployment.

The converter now suppresses value/display for blank-type cells, while preserving formula text and marking those two cells cached=false. Persisted typed numeric zero, text zero, false, negative and error controls remain intact. User sees the count of uncached formulas, without recalc. Re-download XML is byte-for-byte identical. Existing native hidden-data check is also green.

Commands from the stage root: SKILL_TEST_CHROMIUM=/path/to/chromium python scripts/qa-excel-xml-formula-cache.py --baseline /path/to/parent/dist --candidate dist; then python scripts/qa-excel-xml-hidden-data.py dist with the same browser env, and node --test tests/excel-xml.test.cjs. Browser red/green pass, hidden controls pass, Node 5 pass/1 optional JSDOM skip. Generic data only, not HTKK. Draft, not deployed.
