"""Real XLSX test: number 1 rendered as 0001 is not the literal voucher key '1'."""
import io
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright


def upload(locator, rows, num_address=None):
    workbook = Workbook()
    for row in rows:
        workbook.active.append(row)
    if num_address:
        workbook.active[num_address].number_format = "0000"
    payload = io.BytesIO()
    workbook.save(payload)
    locator.set_input_files({"name": "du-lieu-gia.xlsx",
        "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "buffer": payload.getvalue()})


def check(page, baseline):
    e = lambda key: page.locator("#jour-" + key)
    # Declared opening: Dr 112 100,000 / Cr 411 100,000. No other opening balances.
    upload(e("accounts"), [["tai_khoan", "du_no_dau", "du_co_dau"],
        ["112", 100000, 0], ["411", 0, 100000], ["156", 0, 0], ["331", 0, 0]])
    e("period").fill("2026-08")
    head = ["ngay", "ben", "dong", "tai_khoan", "so_tien", "chung_tu"]
    # Independent oracle: two complete, distinct vouchers. No authorization to cross-match.
    balanced = [head, ["2026-08-03","Nợ",1,"156",45000,"0001"],
        ["2026-08-03","Có",2,"331",45000,"0001"],
        ["2026-08-03","Nợ",1,"331",17000,"1"], ["2026-08-03","Có",2,"112",17000,"1"]]

    def export():
        expect(e("export")).to_be_enabled()
        with page.expect_download() as dl:
            e("export").click()
        with dl.value.path().open("rb") as stream:
            wb = load_workbook(stream, data_only=True)
        return {r[0]: r[1:] for r in wb["Can doi"].values}

    upload(e("posts"), balanced)
    e("run").click()
    x = export()
    assert x["112"] == (100000,0,0,17000,83000,0)
    assert x["156"] == (0,0,45000,0,45000,0)
    assert x["331"] == (0,0,17000,45000,0,28000)
    assert x["TONG"] == (100000,100000,62000,62000,128000,128000)
    # An incomplete pair at origin: debit voucher displayed 0001; credit voucher literally 1.
    unresolved = [head, ["2026-08-03","Nợ",1,"156",45000,1],
        ["2026-08-03","Có",2,"331",45000,"1"]]
    upload(e("posts"), unresolved, "F2")
    e("run").click()
    if baseline:
        x = export()
        assert x["TONG"] == (100000,100000,45000,45000,145000,145000)
        return
    expect(e("status")).to_contain_text("Nhật ký · ô Excel F2")
    expect(e("export")).to_be_disabled()
    expect(e("result")).to_be_empty()
    # Once true identities are provided, two unrelated unfinished vouchers still cannot offset.
    unresolved[1][-1] = "0001"
    upload(e("posts"), unresolved)
    e("run").click()
    expect(e("result")).to_contain_text("Chứng từ 0001 không cân")
    expect(e("result")).to_contain_text("Chứng từ 1 không cân")
    expect(e("export")).to_be_disabled()
    # Paired journal layout is protected as well.
    paired = [["ngay","chung_tu","dong","tai_khoan_no","tai_khoan_co","so_tien"],
        ["2026-08-03",1,1,"156","331",45000]]
    upload(e("posts"), paired, "B2")
    e("run").click()
    expect(e("status")).to_contain_text("Nhật ký · ô Excel B2")
    expect(e("export")).to_be_disabled()
    paired[1][1] = "0001"
    upload(e("posts"), paired)
    e("run").click()
    assert export()["TONG"] == (100000,100000,45000,45000,145000,145000)


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                args=["--no-sandbox","--single-process","--disable-gpu"])
    page = browser.new_page(accept_downloads=True, viewport={"width":390,"height":820})
    page.goto(sys.argv[1]+"/journal.html")
    check(page, "--baseline" in sys.argv)
    browser.close()
print("PASS: baseline downloads a falsely balanced 45,000 voucher" if "--baseline" in sys.argv
      else "PASS: native voucher keys protected; independent balanced workbooks reopened")
