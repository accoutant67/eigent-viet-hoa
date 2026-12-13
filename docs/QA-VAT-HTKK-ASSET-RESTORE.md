# VAT and HTKK catalog: asset repair (19:00 lane)
Baseline a1830-root/stage. Public reference ac1730-1209-bank/live-candidate used locally only. No filing, real data, deployment, or HTKK compatibility assertion.

- Catalog baseline failed to render cards: missing htkk-export-gate.js caused a runtime error. The fix preserves exact 3/4-digit filtering and states that the catalog does not itself export statutory Excel/XML. Chromium verified 260 entries and 842 / XML 2.8.3 and 2032 / XML 3.0.9 individually.
- VAT baseline attempted missing group/demo modules, and displayed a fake-input button. The fix restores the verified public combined/split intake, review-only outputs, and replaces broken direct-group panel with existing TT80 quarterly and Q1 reduction review links. The removed direct-group container had no working fields at baseline. Historical assets have special TT89 mapping and a template-export branch outside this repair, so they were not reintroduced. Do not publish standalone vat-842-trial synthetic QA route.
- vat-input.js, vat-ledger.js, vat-engine.js and vat-session-ui.js exactly match the verified public copies, preserving declared-rate guards, percent-cell and foreign-currency validation and old sample-session rejection. TT89 unsupported-column guards remain. vat.js retains existing draft invalidation of scope and deductible confirmations when source/period changes. Native draft template implementation unchanged.

## Local Chromium, synthetic Excel and independent reopen
- Red: catalog 404 and exception; VAT group script missing, demo exposed. Green: catalog exact codes, no missing requests/page errors, no demo, exports blocked with missing inputs.
- Foreign-currency regression: native VND converts with [32]/[33]/[34]/[35]/[36] = 1000/100/1000/100/100 and 0007 kept as text. Foreign currency in raw XLSX/Excel to XML blocks. Successful XML remains internal DU_THAO_KHONG_NOP.
- Explicit-group regression: 8% line 50m/4m and 10% line 30m/3m yield [32]=80m, [33]=7m; 5% line 10m/.5m, 0% 20m and non-taxable 7m yield [34]=117m and [35]=7.5m. Two malformed 0% cases block output. This is explicit classification, not automated determination of eligible rate.
- TT89: 5 cases split/combined, reopened XLSX controls. Nonzero [32b] and [34a] both block all outputs; zero/noted occurrences continue to ordinary controls; stale outputs are not available.
