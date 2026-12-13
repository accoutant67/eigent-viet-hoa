"""Exercise the TNDN browser flow and reopen synthetic XLSX independently."""
import io
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

HEADER = ["ngay", "ma_ban_ghi", "nhom", "so_tien", "tham_chieu_chung_tu"]
ROWS = [
    ["2026-01-14", "DT-1", "doanh_thu", 100000000, "SO-DT"],
    ["2026-02-01", "CP-1", "chi_phi", 60000000, "SO-CP"],
    ["2026-03-14", "T-1", "dieu_chinh_tang_da_xac_minh", 5000000, "BANG-DC"],
    ["2026-03-15", "G-1", "dieu_chinh_giam_da_xac_minh", 0, "BANG-DC-ZERO"],
    ["2026-10-15", "L-1", "lo_duoc_chuyen_da_xac_minh", 10000000, "BANG-LO"],
    ["2026-11-30", "N-1", "tam_nop_da_xac_minh", 4500000, "BIEN-LAI"],
]


def workbook(rows):
    out = io.BytesIO()
    book = Workbook()
    for row in rows:
        book.active.append(row)
    book.save(out)
    return out.getvalue()


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],
                                     args=["--no-sandbox", "--disable-gpu", "--single-process"])
    page = browser.new_page(accept_downloads=True, viewport={"width": 390, "height": 820})
    page.goto(sys.argv[1] + "/tndn.html")
    el = lambda suffix: page.locator("#tndn-" + suffix)
    el("year").fill("2026")
    extra = ["2026-02-07", "DT-EXTRA", "doanh_thu", 20000000, "CT-EXTRA"]
    mode = sys.argv[2]
    for name, data, expected in [
        ("before", [["Nguồn năm 2026"], extra, HEADER, *ROWS],
         (100000000, None, None) if mode == "candidate" else (100000000, 45000000, 35000000)),
        ("after", [["Nguồn năm 2026"], HEADER, extra, *ROWS], (120000000, 65000000, 55000000)),
    ]:
        el("file").set_input_files({"name": "TNDN-TEST.xlsx", "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                                    "buffer": workbook(data)})
        el("verify").check()
        el("run").click()
        expect(el("summary")).to_be_enabled()
        with page.expect_download() as evt:
            el("summary").click()
        result = load_workbook(io.BytesIO(evt.value.path().read_bytes()))["KetQua"]
        vals = {r[0]: r[1:] for r in result.values if r[0]}
        actual = tuple(vals[n][0] for n in ("Doanh thu nguồn", "Chênh lệch sau điều chỉnh đã xác minh", "Chênh lệch tham khảo sau lỗ đã xác minh"))
        assert actual == expected, (name, actual, expected)
        if name == "before" and mode == "candidate":
            expect(el("review-rows")).to_contain_text("trước dòng tiêu đề")
            assert vals["Dòng cần rà"][1] == 1
            with page.expect_download() as trace:
                el("trace").click()
            trace_book = load_workbook(io.BytesIO(trace.value.path().read_bytes()))["KetQua"]
            assert any(r[1] == 2 and r[7:9] == ("CAN_RA", "TEP") for r in trace_book.values), list(trace_book.values)
        else:
            assert vals["Dòng cần rà"][1] == 0
        print(mode, name, actual, "held", vals["Dòng cần rà"][1])
    browser.close()
