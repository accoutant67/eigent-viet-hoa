# /aging targeted production candidate — percent is not VND

Base: exact release directory ac00-root/live-aging as supplied for this check. Candidate modifies only aging-ui.js (detect a percent sign rendered by the active SSF number format on numeric amount input) and aging.html (cache version). Exact originals saved under rollback/ and hashed with replacements. No changes to aging logic, source selection, exports, or privacy. Existing hidden-row guard is byte-identical in place.

A reopened synthetic source had 100,000 debt and two receipts: 99,999 VND and one cell with raw 1 visibly formatted 100%. Exact baseline process let 1 flow as VND and exported zero due with status da_thu_du. Target Chrome candidate blocks the specific payment or debt cell with error and disables download. Plain 1 VND still settles the corrected case, dormant or padding formats are not mistaken for active percent, currency/date controls remain. A separate true workbook test reruns populated hidden receipt/debt/header and empty hidden row, verifies columns and cutoff totals in four bordered tabs and native ID/amount cell types.

See red-green.log, hidden-reg.log, delta.diff, hashes.txt. Did not contact the live website, push, publish, or use real records.
