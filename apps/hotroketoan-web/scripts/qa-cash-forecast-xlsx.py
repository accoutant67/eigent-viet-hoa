"""Independently reopen synthetic browser downloads for the 13-week cash forecast."""
import io
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

URL = sys.argv[1].rstrip("/")
HEAD = ["id", "ngay", "loai", "so_tien", "ngay_kich_ban"]
ROWS = [
    ["0007", "2026-12-07", "THU", 500, "2026-12-14"],
    ["B", "2026-12-13", "CHI", 1200, ""],
    ["C", "2027-03-07", "THU", 60, "2027-03-08"],
]


def xlsx(rows):
    b, dest = Workbook(), io.BytesIO()
    for row in [HEAD, *rows]:
        b.active.append(row)
    b.save(dest)
    return dict(name="KE-HOACH-GIA.xlsx",
                mimeType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                buffer=dest.getvalue())


def info(book):
    return {r[0]: r[1] for r in book["Pham vi"].values}


with sync_playwright() as d:
    browser = d.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                               args=["--no-sandbox", "--single-process", "--disable-gpu"])
    p = browser.new_page(accept_downloads=True, viewport=dict(width=390, height=820))
    errors, outbound = [], []
    p.on("pageerror", lambda err: errors.append(str(err)))

    def gate(route):
        if route.request.url.startswith(URL + "/"):
            route.continue_()
        else:
            outbound.append(route.request.url)
            route.abort()

    p.route("**/*", gate)
    p.goto(URL + "/cash-forecast.html")
    e = lambda s: p.locator("#cash-" + s)

    def download(name="Du-bao-dong-tien-13-tuan.xlsx"):
        with p.expect_download() as result:
            e("save").click()
        assert result.value.suggested_filename == name
        b = load_workbook(io.BytesIO(result.value.path().read_bytes()), data_only=False)
        assert b.sheetnames == ["DuBao13Tuan", "Nguon", "Pham vi"]
        assert b["DuBao13Tuan"].max_row == 14
        return b

    e("sample").click()
    b = download("Gia-lap-du-bao-dong-tien-13-tuan.xlsx")
    assert info(b)["Loại dữ liệu"].startswith("Giả lập")
    assert (b["DuBao13Tuan"]["G2"].value, b["DuBao13Tuan"]["K2"].value) == (300, -200)
    e("files").set_input_files(xlsx(ROWS))
    expect(e("start")).to_have_value("")
    expect(e("opening")).to_have_value("")
    expect(e("confirm")).not_to_be_checked()
    expect(e("save")).to_be_disabled()
    e("run").click()
    expect(e("status")).to_contain_text("Xác nhận")

    def run():
        e("confirm").check()
        e("run").click()

    e("start").fill("2026-12-07")
    e("opening").fill("2000")
    run()
    b = download()
    assert (info(b)["Số dư đầu kỳ"], info(b)["Kết thúc"]) == (2000, "2027-03-07")
    a = b["DuBao13Tuan"]
    assert (a["G2"].value, a["K2"].value, a["L2"].value) == (1300, 800, -500)
    assert (a["G3"].value, a["K3"].value, a["G14"].value, a["K14"].value) == (1300, 1300, 1360, 1300)
    assert a["G2"].data_type == "n"
    assert b["Nguon"]["B2"].value == "0007" and b["Nguon"]["B2"].data_type == "s"
    assert b["Nguon"]["H4"].value == "Ngoài kỳ"
    assert info(b)["Dòng ngoài khung ở ít nhất một phương án"] == 1

    e("opening").fill("0")
    expect(e("confirm")).not_to_be_checked()
    expect(e("save")).to_be_disabled()
    run()
    b = download()
    assert info(b)["Số dư đầu kỳ"] == 0
    assert (b["DuBao13Tuan"]["G2"].value, b["DuBao13Tuan"]["K2"].value) == (-700, -1200)

    e("files").set_input_files(xlsx([*ROWS, ["c", "2026-12-08", "CHI", 10, ""]]))
    expect(e("confirm")).not_to_be_checked()
    run()
    expect(e("out")).to_contain_text("trùng mã")
    expect(e("save")).to_be_disabled()

    large = [[f"L{i}", "2026-12-07", "THU", 999999999999999, ""] for i in range(15)]
    e("files").set_input_files(xlsx(large))
    run()
    exact = download()["DuBao13Tuan"]["G2"]
    assert exact.value == "14999999999999985" and exact.data_type == "s"

    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors and not outbound, (errors, outbound)
    browser.close()
print("Chromium 390px: 4 XLSX downloads reopened; cleared demo, matched week 1/2/13, explicit zero, duplicate held, exact >15-digit total.")
