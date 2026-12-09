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
    output = io.BytesIO()
    book = Workbook()
    for row in [HEADER, *rows]:
        book.active.append(row)
    book.save(output)
    return output.getvalue()


with sync_playwright() as driver:
    browser = driver.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH"),
        args=["--no-sandbox", "--disable-gpu", "--single-process"],
    )
    page = browser.new_page(accept_downloads=True, viewport={"width": 390, "height": 820})
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: requests.append((req.method, req.url)))
    page.goto(sys.argv[1] + "/tndn.html")
    elem = lambda suffix: page.locator("#tndn-" + suffix)
    elem("year").fill("2026")

    def do(rows, extra=False, duplicate=None):
        payload = [{
            "name": "SO-LIEU-GIA.xlsx",
            "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "buffer": workbook(rows),
        }]
        if extra:
            payload.append({"name": "KHONG-DOC.xlsx", "mimeType": payload[0]["mimeType"], "buffer": b"not an XLSX"})
        if duplicate:
            payload.append({"name": "TRUNG-GIA.xlsx",
                            "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                            "buffer": workbook([duplicate])})
        elem("file").set_input_files(payload)
        elem("verify").check()
        elem("run").click()
        expect(elem("summary")).to_be_enabled()
        with page.expect_download() as item:
            elem("summary").click()
        assert item.value.suggested_filename == "TNDN_SOAT_XET_2026.xlsx"
        book = load_workbook(io.BytesIO(item.value.path().read_bytes()))["KetQua"]
        return {r[0]: r[1:] for r in book.values if r[0]}

    calculated = "Chênh lệch sau điều chỉnh đã xác minh"
    after_loss = "Chênh lệch tham khảo sau lỗ đã xác minh"
    accounting = "Kết quả kế toán từ nguồn đã rà"
    clean = do(ROWS)
    assert clean[accounting][0] == 40000000
    assert clean[calculated][0] == 45000000
    assert clean[after_loss][0] == 35000000
    assert clean["Điều chỉnh giảm được xác minh"][0] == 0
    assert clean["Thuế tạm nộp được xác minh"][0] == 4500000
    missing = do([row for row in ROWS if row[1] != "G-1"])
    expect(elem("gaps")).to_contain_text("Thiếu điều chỉnh giảm")
    assert missing[calculated][0] is None and missing[after_loss][0] is None
    held = do([*ROWS, ["2026-06-03", "CP-2", "chi_phi", 123000, ""]])
    assert held[accounting][0] == 40000000 and "Tổng tạm" in held[accounting][2]
    assert held[calculated][0] is None and held[after_loss][0] is None
    unreadable = do(ROWS, extra=True)
    expect(elem("review-rows")).to_contain_text("KHONG-DOC.xlsx")
    expect(elem("review-rows")).to_contain_text("Cả tệp")
    assert unreadable[calculated][0] is None and unreadable[after_loss][0] is None
    repeated = do(ROWS, duplicate=["2026-05-02", " cp-1 ", "chi_phi", 60000000, "SO-CP-BAN-SAO"])
    expect(elem("gaps")).to_contain_text("2 dòng hoặc tệp chưa cộng")
    assert repeated["Dòng cần rà"][1] == 2, repeated["Dòng cần rà"]
    assert repeated["Chi phí nguồn"][0] is None
    assert repeated[calculated][0] is None and repeated[after_loss][0] is None
    hits = elem("review-rows").locator("tr")
    expect(hits).to_have_count(2)
    expect(hits.nth(0)).to_contain_text("SO-LIEU-GIA.xlsx")
    expect(hits.nth(1)).to_contain_text("TRUNG-GIA.xlsx")
    for hit in [hits.nth(0),hits.nth(1)]:
        expect(hit).to_contain_text("Mã bản ghi xuất hiện nhiều lần")
    expect(hits.nth(0).locator("td").nth(1)).to_have_text("3")
    expect(hits.nth(1).locator("td").nth(1)).to_have_text("2")
    with page.expect_download() as trace_item:
        elem("trace").click()
    trace = list(load_workbook(io.BytesIO(trace_item.value.path().read_bytes()))["KetQua"].values)
    assert [(r[0],r[1]) for r in trace[1:] if r[8]=="TRUNG"] == [("SO-LIEU-GIA.xlsx",3),("TRUNG-GIA.xlsx",2)]
    fixed = do(ROWS)
    expect(elem("review")).to_be_hidden()
    expect(hits).to_have_count(0)
    assert fixed[calculated][0] == 45000000 and fixed[after_loss][0] == 35000000
    elem("year").fill("2025")
    expect(elem("verify")).not_to_be_checked()
    expect(elem("summary")).to_be_disabled()
    expect(elem("trace")).to_be_disabled()
    expect(elem("rows")).to_be_empty()
    elem("run").click()
    expect(elem("review")).to_be_visible()
    expect(elem("status")).to_contain_text("0 đã cộng")
    # This workbook can list rejected inputs, but can never inherit prior totals.
    with page.expect_download() as old_year:
        elem("summary").click()
    book = load_workbook(io.BytesIO(old_year.value.path().read_bytes()))["KetQua"]
    values = {r[0]: r[1] for r in book.values if r[0]}
    assert values["Năm đối chiếu"] == "2025" and values[calculated] is None and values[accounting] is None
    elem("sample").click()
    expect(elem("status")).to_contain_text("Giả lập")
    with page.expect_download() as demo:
        elem("summary").click()
    assert demo.value.suggested_filename.endswith("_GIA_LAP_KHONG_NOP.xlsx")
    mark = load_workbook(io.BytesIO(demo.value.path().read_bytes()))["Pham vi"]["A2"].value
    assert mark == "DỮ LIỆU GIẢ LẬP, KHÔNG DÙNG ĐỂ KÊ KHAI"
    elem("year").fill("2024")
    expect(elem("summary")).to_be_disabled()
    expect(elem("file-count")).to_have_text("Chưa chọn tệp.")
    assert not errors, errors
    assert all(m == "GET" and (url.startswith(sys.argv[1] + "/") or url.startswith("blob:"))
               for m, url in requests), requests
    browser.close()
print("PASS browser → independent XLSX reopen: exact bridge and explicit zero; missing, held, unreadable and cross-file duplicates leave derived cells blank; removing the copy restores exact amounts; switching year resets both approval and export; demo explicitly marked")
