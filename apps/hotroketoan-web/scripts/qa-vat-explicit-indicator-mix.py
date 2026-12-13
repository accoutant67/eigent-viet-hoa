"""Native Excel browser check of explicit VAT indicator classification; no HTKK."""
from io import BytesIO
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

H=["ngay","so","ky_hieu","mst_ban","mst_mua","trang_thai","tien_hang","tien_thue","tong","ct_hang","ct_thue"]
TAXPAYER, COUNTERPARTY="0000000020","0000000030"
SELL=[("26","",7_000_000,0,None),("29","",20_000_000,0,0),
      ("30","31",10_000_000,500_000,.05),("32","33",50_000_000,4_000_000,.08),
      ("32","33",30_000_000,3_000_000,.10)]
EXPECTED={"26":7_000_000,"29":20_000_000,"30":10_000_000,"31":500_000,
          "32":80_000_000,"33":7_000_000,"34":117_000_000,"35":7_500_000}


def upload(locator, sell=False, mutation=""):
    w=Workbook()
    s=w.active
    s.title="VAT gia lap"
    s.append(H+(["thue_suat_tham_khao"] if sell else []))
    if sell:
        for i,(base,tax,net,vat,rate) in enumerate(SELL,1):
            if i==2 and mutation=="with-money":
                vat=1
            if i==2 and mutation=="zero-code":
                tax=0
            s.append(["2025-03-08",f"{i:04d}","TEST",TAXPAYER,COUNTERPARTY,
                      "NORMAL",net,vat,net+vat,base,tax,rate])
            if rate is not None:
                s[f"L{i+1}"].number_format="0%"
    f=BytesIO()
    w.save(f)
    w.close()
    if sell:
        control=load_workbook(BytesIO(f.getvalue()))
        assert control.active["L5"].value==.08 and control.active["L5"].number_format=="0%"
        control.close()
    locator.set_input_files({"name":"ban.xlsx" if sell else "mua-khong-phat-sinh.xlsx",
        "mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","buffer":f.getvalue()})


def scenario(page):
    e=lambda k:page.locator("#vat-"+k)
    upload(e("file-buy"))
    e("period").fill("2025-Q1")
    e("ver").select_option("TT80")
    e("mst").fill(TAXPAYER)
    e("opening").fill("0")
    e("deduct").fill("0")
    for mutation in ("","with-money","zero-code",""):
        upload(e("file-sell"),True,mutation)
        expect(e("export-xlsx")).to_be_disabled()
        e("scope").check()
        e("run").click()
        if mutation:
            reason={"with-money":"Có thuế nhưng không có chỉ tiêu thuế",
                    "zero-code":"Cặp mã chỉ tiêu không hỗ trợ"}[mutation]
            expect(e("results")).to_contain_text(reason)
            expect(e("results")).to_contain_text("VAT gia lap:3")
            expect(e("approve")).to_be_disabled()
            expect(e("export-xlsx")).to_be_disabled()
            expect(e("export")).to_be_disabled()
        else:
            expect(e("status")).to_contain_text("Đã điền bảng kê")
            e("approve").check()
            with page.expect_download() as d:
                e("export-xlsx").click()
            wb=load_workbook(BytesIO(d.value.path().read_bytes()),data_only=True)
            inds={r[0]:r[2] for r in list(wb["ChiTieu"].values)[1:]}
            assert {k:inds[k] for k in EXPECTED}==EXPECTED
            assert all(type(inds[k]) is int for k in EXPECTED)
            assert len(list(wb["Bán ra"].values))==6
            wb.close()
        print("PASS",mutation or "reopened-XLSX")


if __name__=="__main__":
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                  args=["--no-sandbox","--single-process","--disable-gpu"])
        page=browser.new_page(accept_downloads=True,viewport={"width":390,"height":820})
        page.goto(sys.argv[1].rstrip("/")+"/vat.html")
        scenario(page)
        browser.close()
