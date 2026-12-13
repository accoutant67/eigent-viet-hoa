"""Internal synthetic Excel -> Chromium -> actual Excel download -> openpyxl oracle."""
import functools
import io
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("dist", type=Path)
parser.add_argument("chromium", type=Path)
parser.add_argument("--baseline", action="store_true")
args = parser.parse_args()

def xlsx(name, title, rows, number_format=None):
    w = Workbook()
    w.active.title = title
    for row in rows:
        w.active.append(row)
    if number_format:
        w.active["B5"].number_format = number_format
    b = io.BytesIO()
    w.save(b)
    return {"name": name, "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "buffer": b.getvalue()}

bankrows = [["Sao kê giao dịch"], [], ["Mã tham chiếu", "Tiền vào", "Mã giao dịch"],
            ["  ck  001 ", 700000, "0001"], ["AB 002", 400000, "0002"], [None, 5000, "0003"]]
bank = xlsx("sao-ke.xlsx", "Tháng 11", bankrows)
inv = xlsx("cong-no.xlsx", "Phải thu", [["id", "so_tien", "tham_chieu"],
           ["INV01", 700000, "CK 001"], ["INV02", 500000, "AB 002"]])
server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(SimpleHTTPRequestHandler, directory=str(args.dist.resolve())))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=str(args.chromium.resolve()), args=["--no-sandbox", "--single-process", "--disable-gpu"])
        page = browser.new_page(viewport={"width": 390, "height": 844}, accept_downloads=True)
        external = []
        errors = []
        addr = f"http://127.0.0.1:{server.server_port}"
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(addr + "/") else (external.append(route.request.url), route.abort()))
        page.goto(addr + "/bank.html")
        run = page.locator("#bank-run")
        export = page.locator("#bank-export")
        status = page.locator("#bank-status")
        confirm = page.locator("#bank-confirm")
        source = page.locator("#bank-source")
        source.set_input_files(bank)
        page.locator("#bank-invoices").set_input_files(inv)
        run.click()
        expect(status).to_contain_text("Xác nhận")
        expect(export).to_be_disabled()
        confirm.check()
        run.click()
        expect(export).to_be_enabled()
        with page.expect_download() as download:
            export.click()
        book = load_workbook(io.BytesIO(Path(download.value.path()).read_bytes()), data_only=False)
        rows = list(book["Doi chieu"].values)
        assert len(rows) == 6 and [sum(row[6] for row in rows[1:] if row[3] == key) for key in ("SAO_KE", "HOA_DON")] == [1105000, 1200000]
        assert rows[1][2:] == ("CK 001","SAO_KE",4,"0001",700000)
        assert book["Doi chieu"]["F2"].data_type == "s" and book["Doi chieu"]["G2"].data_type == "n"
        print("confirmed: integer totals, original ID, physical source row")
        if args.baseline:
            assert "Truy vet" not in book.sheetnames
            print("baseline: raw reference/filename/sheet/address unavailable")
        else:
            trs = list(book["Truy vet"].values)
            assert trs[1:] == [
                (1, "SAO_KE", "sao-ke.xlsx", "Tháng 11", 4, "A4", "  ck  001 ", "CK 001"),
                (1, "HOA_DON", "cong-no.xlsx", "Phải thu", 2, "C2", "CK 001", "CK 001"),
                (2, "SAO_KE", "sao-ke.xlsx", "Tháng 11", 5, "A5", "AB 002", "AB 002"),
                (2, "HOA_DON", "cong-no.xlsx", "Phải thu", 3, "C3", "AB 002", "AB 002"),
                (3, "SAO_KE", "sao-ke.xlsx", "Tháng 11", 6, "A6", None, None),
            ], trs
            print("confirmed: five origin rows including a blank ref; same row order, source filenames, exact casing and whitespace, native addresses")
        source.set_input_files(xlsx("sao-ke-ngoai-te.xlsx","Tháng 11",bankrows,'[$$-409]#,##0'))
        expect(confirm).not_to_be_checked()
        expect(export).to_be_disabled()
        if not args.baseline:
            confirm.check()
            run.click()
            expect(status).to_contain_text("B5")
            expect(status).to_contain_text("ngoại tệ")
            expect(export).to_be_disabled()
            print("confirmed: replacing inputs clears result; preexisting draft VND guard still blocks foreign-currency input")
        assert not external and not errors,(external,errors)
        browser.close()
finally:
    server.shutdown()
