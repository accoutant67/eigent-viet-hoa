"""Real browser bank export and new-source verification using synthetic XLSX only."""
import io
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright


def upload(el, name, rows, formats=None):
    book = Workbook()
    for row in rows:
        book.active.append(row)
    for cell,fmt in (formats or {}).items():
        book.active[cell].number_format=fmt
    data = io.BytesIO()
    book.save(data)
    el.set_input_files({"name": name + ".xlsx",
                        "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                        "buffer": data.getvalue()})


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                         args=["--no-sandbox", "--single-process", "--disable-gpu"])
    page = browser.new_page(accept_downloads=True, viewport={"width": 390, "height": 820})
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: requests.append((req.method, req.url)))
    page.goto(sys.argv[1] + "/bank.html")
    elem = lambda x: page.locator("#bank-" + x)
    elem("example").click()
    expect(elem("status")).to_contain_text("Giả lập:")
    with page.expect_download() as response:
        elem("export").click()
    assert response.value.suggested_filename == "doi_soat_thu_tien_gia_lap.xlsx"
    wb = load_workbook(io.BytesIO(response.value.path().read_bytes()), data_only=True)
    assert wb["Pham vi"]["A2"].value == "DỮ LIỆU GIẢ LẬP, KHÔNG DÙNG ĐỂ HẠCH TOÁN"
    detail = list(wb["Doi chieu"].values)[1:]
    assert sum(row[6] for row in detail if row[3] == "SAO_KE") == 1_565_000
    assert sum(row[6] for row in detail if row[3] == "HOA_DON") == 1_730_000
    head = ["id", "tham_chieu", "so_tien"]
    upload(elem("source"), "sao-ke-thu", [head, ["B01", "RX", 90000]])
    expect(elem("export")).to_be_disabled()
    upload(elem("invoices"), "hoa-don-thu", [head, ["I01", "RX", 90000]])
    elem("confirm").check()
    elem("run").click()
    expect(elem("export")).to_be_enabled()
    with page.expect_download() as response:
        elem("export").click()
    assert response.value.suggested_filename == "doi_soat_thu_tien_soat_xet.xlsx"
    wb = load_workbook(io.BytesIO(response.value.path().read_bytes()), data_only=True)
    detail = list(wb["Doi chieu"].values)[1:]
    assert len(detail) == 2 and [r[5:] for r in detail] == [("B01", 90000), ("I01", 90000)]
    assert "Pham vi" not in wb.sheetnames

    # Excel can show 0001 while storing numeric 1; previously it falsely matched text 1.
    upload(elem("source"), "sao-ke-gia-kieu-so", [head, ["B02", 1, 90000]], {"B2": "0000"})
    upload(elem("invoices"), "cong-no-text-1", [head, ["I02", "1", 90000]])
    elem("confirm").check()
    elem("run").click()
    expect(elem("status")).to_contain_text("dòng Excel 2: tham_chieu cần là Văn bản")
    expect(elem("export")).to_be_disabled()
    # Localized reordered headers + title must map to the original row and type.
    upload(elem("source"), "sao-ke-text", [["Bảng sao kê"], [None], ["Tiền vào", "Mã tham chiếu", "Mã giao dịch"],
           [91000, "0001", "0010"], [92000, "1", "0011"]])
    upload(elem("invoices"), "cong-no-text", [head, ["0012", "0001", 91000], ["0013", "1", 92000]])
    elem("confirm").check()
    elem("run").click()
    expect(elem("export")).to_be_enabled()
    with page.expect_download() as response:
        elem("export").click()
    wb = load_workbook(io.BytesIO(response.value.path().read_bytes()), data_only=True)
    detail=list(wb["Doi chieu"].values)[1:]
    assert [(r[1],r[2],r[4],r[5],r[6]) for r in detail]==[
       ("Khớp 1–1","0001",4,"0010",91000),("Khớp 1–1","0001",2,"0012",91000),
       ("Khớp 1–1","1",5,"0011",92000),("Khớp 1–1","1",3,"0013",92000)]
    assert sum(r[6] for r in detail if r[3]=="SAO_KE")==183000
    upload(elem("invoices"), "cong-no-id-so", [head, [12, "0001", 91000]], {"A2":"0000"})
    elem("confirm").check()
    elem("run").click()
    expect(elem("status")).to_contain_text("Hóa đơn · dòng Excel 2: id cần là Văn bản")
    expect(elem("export")).to_be_disabled()

    elem("balance-demo").click()
    expect(elem("balance-status")).to_contain_text("Giả lập: Khớp số học")
    upload(elem("balance-file"), "sao-ke-moi", [["id", "loai", "so_tien"],
           ["001", "VAO", 700000], ["002", "RA", 192000]])
    expect(elem("balance-confirm")).not_to_be_checked()
    expect(elem("balance-result")).to_be_empty()
    expect(elem("balance-start")).to_have_value("")
    expect(elem("balance-end")).to_have_value("")
    elem("balance-run").click()
    expect(elem("balance-status")).to_contain_text("Xác nhận đúng phạm vi")
    elem("balance-confirm").check()
    elem("balance-run").click()
    expect(elem("balance-status")).to_contain_text("Điền cả hai số dư VND nguyên theo sao kê")
    elem("balance-start").fill("1000000")
    elem("balance-end").fill("1500000")
    expect(elem("balance-confirm")).not_to_be_checked()
    elem("balance-confirm").check()
    elem("balance-run").click()
    expect(elem("balance-status")).to_contain_text("Lệch số dư")
    expect(elem("balance-result")).to_contain_text("-8.000 VND")
    elem("balance-end").fill("1508000")
    expect(elem("balance-confirm")).not_to_be_checked()
    expect(elem("balance-result")).to_be_empty()
    elem("balance-confirm").check()
    elem("balance-run").click()
    expect(elem("balance-status")).to_contain_text("Khớp số học")
    expect(elem("balance-result")).to_contain_text("Chênh lệch (theo sao kê trừ tính lại): 0 VND")

    upload(elem("balance-file"), "so-du-id-kieu-so", [["id", "loai", "so_tien"], [1, "VAO", 500000]], {"A2":"000"})
    elem("balance-confirm").check()
    elem("balance-run").click()
    expect(elem("balance-status")).to_contain_text("dòng Excel 2: id cần là Văn bản")
    expect(elem("balance-result")).to_be_empty()

    elem("balance-demo").click()
    elem("balance-start").fill("999999")
    expect(elem("balance-end")).to_have_value("")
    expect(elem("balance-confirm")).not_to_be_checked()
    assert not errors, errors
    assert all(m == "GET" and (url.startswith(sys.argv[1] + "/") or url.startswith("blob:"))
               for m, url in requests), requests
    browser.close()
print("PASS: sample flag persisted in XLSX, real-mode fixture does not inherit demo, input replaces demo amounts and requires a fresh confirmation")
