"""Real Chromium forecast export check with a fixed independent 13-week oracle."""
import argparse
from io import BytesIO
import os

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

b=Workbook()
b.active.append(["id","ngay","loai","so_tien","ngay_kich_ban"])
for row in (
    ("0001","2026-12-13","THU",20_000,"2026-12-14"),
    ("0002","2027-03-07","THU",40_000,"2027-03-08"),
    ("0003","2027-03-08","THU",5_000,"2027-03-07"),
    ("0004","2026-12-06","THU",10_000,None),
):
    b.active.append(row)
buf=BytesIO()
b.save(buf)
PAYLOAD={"name":"13-tuan-gia-lap.xlsx","mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","buffer":buf.getvalue()}

def replay(page,url,*,old=False):
    page.goto(url.rstrip("/")+"/cash-forecast.html")
    el=lambda k:page.locator("#cash-"+k)
    el("files").set_input_files(PAYLOAD)
    el("start").fill("2026-12-07")
    el("opening").fill("100000")
    if el("confirm").count(): el("confirm").check()
    el("run").click()
    expect(el("save")).to_be_enabled()
    with page.expect_download() as d: el("save").click()
    out=load_workbook(BytesIO(d.value.path().read_bytes()),data_only=True)
    s=out["DuBao13Tuan"]
    actual={k:int(s[k].value) for k in ("G2","K2","G3","K3","G14","K14","L14")}
    expected={"G2":120_000,"K2":100_000,"G3":120_000,"K3":120_000,
              "G14":160_000,"K14":125_000,"L14":-35_000}
    assert actual==expected,actual
    assert [s[k].value for k in ("B2","C14")]==["2026-12-07","2027-03-07"]
    assert out["Nguon"].max_row==5
    assert all(s[k].data_type==("s" if old else "n") for k in expected),[s[k].data_type for k in expected]
    print("public replay" if old else "candidate",actual,"text" if old else "numeric")

if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("candidate")
    cli.add_argument("--prior")
    args=cli.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                  args=["--no-sandbox","--single-process","--disable-gpu"])
        page=browser.new_page(accept_downloads=True)
        if args.prior: replay(page,args.prior,old=True)
        replay(page,args.candidate)
        browser.close()
