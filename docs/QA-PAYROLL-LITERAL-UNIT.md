# Payroll Excel unit labels regression
The workbook's money-input contract is actual whole VND. Excel permits displaying a unit label without scaling its underlying number, e.g. the value 12 and style `0" nghìn đồng"`. The prior numeric scaling-comma check could not see this label. It could report 12 VND as matched although the source reads 12 thousand đồng. Never guess whether the displayed label or raw value represents the user's intent. Show the exact cell, ask to verify and enter whole VND, with no export from ambiguous inputs.

Run `python scripts/qa-payroll-literal-unit.py dist /path/to/chromium`; append `--baseline` only against the prior dist for the red assertion. Browser downloads are reopened with openpyxl. Four bad styles (nghìn, triệu, tỷ and THOUSAND) and three ordinary or literal-format controls are used. The latter keep 12,000 numeric, employee ID 0007 text, and framed output. Separate hidden-column browser suite rerun green. Payroll/MST/BHXH unit regression 29 pass, 1 optional native XLS fixture skipped; no approved code was touched.

These are synthetic local tests, not a tax or BHXH certification or deployment.
