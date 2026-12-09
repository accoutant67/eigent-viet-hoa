# FY2025 TNDN: hold if a non-empty source row is hidden

Scope: standalone draft `/tndn-tam-nop-2025.html`, an internal review only. Tested exact pre-change draft checkout and candidate at 390 px with the browser's downloaded framed input templates and entirely fictional data. No change to ordinary TNDN, fiscal period, rules, official form mapping, out-of-scope cases, amount types, Excel format, Windows or filing compatibility.

[Cục Thuế Hà Nội guidance on FY2025, as published by the Government portal](https://xaydungchinhsach.chinhphu.vn/huong-dan-quyet-toan-thue-thu-nhap-doanh-nghiep-nam-2025-119260327172451238.htm), part I.1, gives the threshold of 80% of the annual liability across four quarters (refers to NĐ 91/2022/NĐ-CP). The visibility safeguard is an internal data integrity control, **not a statutory rule that a paid but hidden row loses validity**.

Independent oracle: final 100m, minimum 80m. Visible validated 60m alone would have a 20m shortfall at the cutoff. A second plainly visible and confirmed timely receipt of 20m brings the paid total to 80m and shortfall to 0. A hidden row does not prove whether a receipt is intentional, omitted or out of scope; before an unhidden full source is reviewed, neither total may be represented as verified.

Red: hide receipt row 3 (20m) in the same synthetic workbook; exact draft exports 80m/zero shortfall, with no indication that it counted hidden evidence. Browser downloads and reopens Excel, including both frame borders and frozen headers. Green: name `ChungTu!3` and hold result and export; independent hidden header `ChungTu!1` and hidden assessment evidence `QuyetToan!2` also hold. Truly blank hidden row(s) are inert; visible 60m+20m remains 80m/zero shortfall and its framed Excel opens normally. Prior regressions retained: late vs timely, duplicate evidence, wrong year/format, unfilled no-activity vs independently confirmed zero and stale export reset on changed cutoff. Browser trace sends no external requests. No statutory exports or fee calculations.

Repro (required Playwright and saved executable Chromium):
```sh
export CHROMIUM_PATH=path/to/chromium
python scripts/qa-tndn-tam-nop-2025-hidden-row.py path/to/before/dist --baseline
python scripts/qa-tndn-tam-nop-2025-hidden-row.py path/to/after/dist
```

The change checks physical row indices reported by the existing bundled XLSX parser; the shared XLSX parser and core 80% logic are untouched. The test edits only copies of browser-generated, empty fixtures in a temporary directory.
