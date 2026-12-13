# Kho: mã hàng chứa ký tự ẩn
Baseline mobile Chromium test uploaded two Excel sources. Item `0001` and the same visible digits plus U+200B appeared as two apparently identical keys. The tool calculated 3510 and 6 kg independently and marked both Khớp; the two rows were confirmed in the downloaded framed XLSX.

The opening/physical count and movement input now reject default-ignorable Unicode in a native item key, reporting exact source and physical cell. The parser checks both native and generic reader values so a reader swallowing an invisible variation cannot suppress the warning. It does not guess, merge, or rewrite codes. Separate literal codes `0001` and `1` remain separate.

Five real browser rejection cases (including BOM and supplementary variation), two valid Excel downloads reopened in openpyxl. Tests checked exact stock, source row, text typing, borders and freeze panes on all sheets. Node regression: 10 pass, one existing optional browser skip. Only synthetic data tested; no deployment.
