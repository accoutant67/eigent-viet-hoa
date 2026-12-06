"""Verify actual browser XLSX downloads; option --known-old demonstrates prior issue."""
import io
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

OLD = "--known-old" in sys.argv
BASE = sys.argv[1].rstrip("/")
HEAD = ["ngay","so","ky_hieu","mst_ban","tien_hang","tien_thue","tong","mst_mua","tien_te"]
ROW = ["2026-07-02","0001","TESTA","0000000001",6500,0,6500,"0000000002"]


def fixture(currency):
    b=Workbook()
    b.active.append(HEAD)
    b.active.append([*ROW,currency])
    o=io.BytesIO()
    b.save(o)
    return {"name": "gia-lap.xlsx",
            "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "buffer": o.getvalue()}


with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                               args=["--no-sandbox","--single-process","--disable-gpu"])
    page=browser.new_page(accept_downloads=True)
    page.goto(BASE+"/invoice.html")
    el=lambda n:page.locator("#inv-"+n)
    for currency in ("USD","VND",""):
        el("file").set_input_files(fixture(currency))
        el("period").fill("2026-07")
        el("run").click()
        expect(el("report")).to_be_enabled()
        with page.expect_download() as event:
            el("report").click()
        row=list(load_workbook(event.value.path().open("rb"),data_only=True)["SoatXet"].values)[1]
        wanted=currency=="USD" and not OLD
        assert row[9]==("CAN_RA" if wanted else "KHONG_PHAT_HIEN_SAI_LECH_CO_BAN"),row
        assert row[10]==("TIEN_TE" if wanted else None),row
        if wanted: assert "USD" in row[11]
        assert row[3]=="0001" and int(row[8])==6500
        print(currency or "(blank)",row[9:12])
    browser.close()
