"""Synthetic browser check, no live or private customer data."""
import io
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

URL = sys.argv[1].rstrip("/")
HEADER_I = ["id_cong_no", "ma_khach", "ngay_ghi_nhan", "han_thanh_toan", "so_phai_thu"]
HEADER_P = ["id_khoan_thu", "id_cong_no", "ngay_thu", "so_da_thu"]
INVOICES = [
    ["0007", "0004", "2026-02-01", "2026-03-01", 900000],
    ["CN02", "0004", "2026-03-28", "2026-04-05", 250000],
    ["CN03", "KH02", "2026-03-15", "2026-03-25", 400000],
    ["CN04", "KH03", "2026-04-07", "2026-04-30", 120000],
]
PAYMENTS = [
    ["0001", "0007", "2026-03-31", 300000],
    ["0002", "0007", "2026-04-01", 100000],
    ["0003", "cn03", "2026-03-31", 400000],
    ["0004", "CN04", "2026-04-07", 20000],
]


def xlsx(name, rows):
    b, buf = Workbook(), io.BytesIO()
    for row in rows:
        b.active.append(row)
    b.save(buf)
    return dict(name=name + ".xlsx",
                mimeType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                buffer=buf.getvalue())


def scope(b):
    return {row[0]: row[1] for row in b["Pham vi"].values}


with sync_playwright() as d:
    browser = d.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                               args=["--no-sandbox", "--disable-gpu", "--single-process"])
    errors, outbound = [], []
    p = browser.new_page(accept_downloads=True, viewport=dict(width=390, height=820))
    p.on("pageerror", lambda error: errors.append(str(error)))

    def gate(route):
        if route.request.url.startswith(URL + "/"):
            route.continue_()
        else:
            outbound.append(route.request.url)
            route.abort()

    p.route("**/*", gate)
    p.goto(URL + "/aging.html")
    e = lambda suffix: p.locator("#aging-" + suffix)

    def download(filename):
        with p.expect_download() as event:
            e("export").click()
        assert event.value.suggested_filename == filename
        book = load_workbook(io.BytesIO(event.value.path().read_bytes()), data_only=False)
        assert book.sheetnames == ["Tuoi no", "Pham vi", "Vet khoan thu", "No ngoai ngay chot"]
        return book

    e("demo").click()
    expect(e("status")).to_contain_text("Giả lập")
    b = download("gia_lap_tuoi_no_2026-03-31.xlsx")
    assert scope(b)["Loại dữ liệu"] == "Giả lập, không dùng ghi sổ"
    e("date").fill("2026-03-31")
    e("invoices").set_input_files(xlsx("cong-no-gia", [HEADER_I, *INVOICES]))
    e("payments").set_input_files(xlsx("khoan-thu-gia", [HEADER_P, *PAYMENTS]))
    expect(e("confirm")).not_to_be_checked()
    e("run").click()
    expect(e("status")).to_contain_text("Xác nhận phạm vi")
    expect(e("export")).to_be_disabled()

    def run():
        e("confirm").check()
        e("run").click()

    run()
    expect(e("result")).to_contain_text("850.000")
    b = download("tuoi_no_2026-03-31.xlsx")
    s = scope(b)
    assert (s["Ngày chốt"], s["Phải thu"], s["Đã thu"], s["Còn phải thu"]) == (
        "2026-03-31", 1550000, 700000, 850000
    )
    assert (s["Khoản nợ ngoài ngày chốt"], s["Khoản thu ngoài ngày chốt"]) == (1, 2)
    assert tuple(b["No ngoai ngay chot"].values)[1] == (
        5, "CN04", "KH03", "2026-04-07", "2026-04-30", 120000
    )
    got = list(b["Vet khoan thu"].values)[1:]
    assert [x[7] for x in got] == [300000, 0, 400000, 0]
    assert (got[2][2], got[2][3]) == ("cn03", "CN03")
    assert sum(x[7] for x in got) == s["Đã thu"]
    assert [x[8] for x in list(b["Tuoi no"].values)[1:]] == [600000, 250000, 0]
    assert b["Tuoi no"]["C2"].value == "0007" and b["Tuoi no"]["C2"].data_type == "s"
    assert b["Tuoi no"]["D2"].value == "0004"

    e("date").fill("2026-04-01")
    expect(e("confirm")).not_to_be_checked()
    expect(e("export")).to_be_disabled()
    run()
    b = download("tuoi_no_2026-04-01.xlsx")
    assert scope(b)["Còn phải thu"] == 750000 and scope(b)["Đã thu"] == 800000
    assert list(b["Vet khoan thu"].values)[2][7] == 100000
    assert b["Tuoi no"]["J2"].value == 31 and b["Tuoi no"]["K2"].value == "qua_han_31_60"

    e("payments").set_input_files(xlsx("khoan-thu-gia-trung", [HEADER_P, *PAYMENTS, PAYMENTS[0]]))
    expect(e("confirm")).not_to_be_checked()
    run()
    expect(e("result")).to_contain_text("dòng 6")
    expect(e("export")).to_be_disabled()
    e("payments").set_input_files(xlsx("khoan-thu-gia-rong", [HEADER_P]))
    run()
    b = download("tuoi_no_2026-04-01.xlsx")
    assert scope(b)["Đã thu"] == 0 and scope(b)["Còn phải thu"] == 1550000
    assert b["Vet khoan thu"].max_row == 1

    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors and not outbound, (errors, outbound)
    browser.close()
print("Chromium 390px: 4 XLSX downloads reopened; 850k -> 750k, 30 -> 31 days, trace, explicit zero, duplicate rejected.")
