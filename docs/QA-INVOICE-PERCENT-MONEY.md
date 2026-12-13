# Hóa đơn: không dùng phần trăm làm tiền
On the previous invoice UI, Chromium's real workbook reader rendered 0.5/0.05/0.55 as 50%/5%/55%. The reopened framed report silently treated the values as VND and marked the row clear. With an independent 660000 VND XML sibling, the clear total was incorrectly 660000.55.

The Excel reader now holds the invoice for numeric money cells whose format has a genuine percent operator, shows the exact cell and field, and blanks that cell in the review report under the already established invalid-money policy. Quoted or escaped literal percent characters and grouping formats remain admissible. No guessed monetary conversion or filing claim.

Synthetic Chromium at 390px checks each money field, literal controls, date and foreign currency, seven actual framed XLSX downloads reopened through openpyxl; independent clean XML 660000 remains. No outbound requests or JS errors. Not deployed.
