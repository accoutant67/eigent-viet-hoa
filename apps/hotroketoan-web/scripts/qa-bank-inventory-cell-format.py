"""Browser A/B: native Excel date/time serials must not become money or stock quantities."""
import io
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright


def upload(el, rows, styled_cell=None, fmt='yyyy-mm-dd'):
    book = Workbook()
    for row in rows:
        book.active.append(row)
    if styled_cell:
        book.active[styled_cell].number_format = fmt
    data = io.BytesIO()
    book.save(data)
    el.set_input_files({"name": "gia-lap.xlsx",
                        "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                        "buffer": data.getvalue()})


def probe(page, baseline=False):
    elem = lambda x: page.locator("#bank-" + x)
    bank = [["Sao kê giả lập"], [None, None, None], ["Ghi có", "Mã tham chiếu", "Mã giao dịch"],
            [45000, "RF01", "0007"]]
    invoice = [["Mã dòng hóa đơn", "Số tiền phải thu", "Tham chiếu"], ["I01", 45000, "RF01"]]
    head = ["loai", "so_tien", "id"]
    balance = [head, ["VAO", 45000, "0008"], ["PHI", 1200, "0009"]]

    def reconcile_check():
        elem("confirm").check()
        elem("run").click()

    def balances_check():
        elem("balance-start").fill("100000")
        elem("balance-end").fill("143800")
        elem("balance-confirm").check()
        elem("balance-run").click()

    def assert_download():
        expect(elem("export")).to_be_enabled()
        with page.expect_download() as exported:
            elem("export").click()
        workbook = load_workbook(exported.value.path().open("rb"), data_only=True)
        detail = list(workbook["Doi chieu"].values)[1:]
        assert [(r[1], r[4], r[5], r[6]) for r in detail] == [
            ("Khớp 1–1", 4, "0007", 45000), ("Khớp 1–1", 2, "I01", 45000)]

    upload(elem("source"), bank)
    upload(elem("invoices"), invoice)
    reconcile_check()
    assert_download()
    upload(elem("source"), bank, "A4")
    reconcile_check()
    if baseline:
        assert_download()
    else:
        expect(elem("status")).to_contain_text("Sao kê · ô Excel A4")
        expect(elem("result")).to_be_empty()
        expect(elem("export")).to_be_disabled()
        upload(elem("source"), bank)
        upload(elem("invoices"), invoice, "B2", "[h]:mm:ss")
        reconcile_check()
        expect(elem("status")).to_contain_text("Hóa đơn · ô Excel B2")
        expect(elem("export")).to_be_disabled()
        upload(elem("invoices"), invoice, "B2", '#,##0 "VND"')
        reconcile_check()
        assert_download()

    upload(elem("balance-file"), balance)
    balances_check()
    expect(elem("balance-status")).to_contain_text("Khớp số học")
    expect(elem("balance-result")).to_contain_text("143.800")
    upload(elem("balance-file"), balance, "B2")
    balances_check()
    if baseline:
        expect(elem("balance-status")).to_contain_text("Khớp số học")
    else:
        expect(elem("balance-status")).to_contain_text("Sao kê kiểm số dư · ô Excel B2")
        expect(elem("balance-result")).to_be_empty()


def probe_inventory(page, baseline=False):
    elem = lambda x: page.locator("#inv-" + x)
    opening = [["ma_hang", "don_vi", "ton_dau", "ton_cuoi_doi_chieu"], ["0001", "cai", 12, 45012]]
    movement = [["ngay", "so_ct", "dong", "ma_hang", "don_vi", "loai", "so_luong"],
                ["2026-11-16", "0010", 1, "0001", "cai", "NHAP", 45000]]

    def inventory_download():
        expect(elem("save")).to_be_enabled()
        with page.expect_download() as exported:
            elem("save").click()
        wb = load_workbook(exported.value.path().open("rb"), data_only=True)
        r = wb["NhapXuatTon"][2]
        assert [c.value for c in r] == ["0001", "cai", 12, 45000, 0, 45012, 45012, 0, "Khớp"]
        assert r[0].data_type == "s" and all(c.data_type == "n" for c in r[2:8])

    page.goto(sys.argv[1] + "/inventory.html")
    elem("period").fill("2026-11")
    upload(elem("opening"), opening)
    upload(elem("moves"), movement)
    elem("run").click()
    inventory_download()
    upload(elem("moves"), movement, "G2", "[h]:mm:ss")
    elem("run").click()
    if baseline:
        inventory_download()
    else:
        expect(elem("status")).to_contain_text("Nhập xuất · ô Excel G2")
        expect(elem("output")).to_be_empty()
        expect(elem("save")).to_be_disabled()
        upload(elem("moves"), movement, "G2", "#,##0.000")
        for address in ["C2", "D2"]:
            upload(elem("opening"), opening, address)
            elem("run").click()
            expect(elem("status")).to_contain_text("Tồn đầu · ô Excel " + address)
            expect(elem("save")).to_be_disabled()
        upload(elem("opening"), opening)
        elem("run").click()
        inventory_download()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                         args=["--no-sandbox", "--single-process", "--disable-gpu"])
    page = browser.new_page(accept_downloads=True, viewport={"width": 390, "height": 820})
    page.goto(sys.argv[1] + "/bank.html")
    baseline = "--baseline" in sys.argv
    probe(page, baseline)
    probe_inventory(page, baseline)
    browser.close()
print("PASS: baseline reproduces false money and quantity match" if baseline else
      "PASS: six bad money/quantity cells blocked; actual numeric workbooks reopened")
