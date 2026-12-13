"""Compare real native XLSX date/elapsed cells against legitimate VND in Chromium."""
import io
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

POSTS=[["ngay","chung_tu","dong","tai_khoan_no","tai_khoan_co","so_tien"],
       ["2026-07-03","0007",1,"156","331",45000]]
DEFS=[["tai_khoan","du_no_dau","du_co_dau"],
      ["112",45000,0],["156",0,0],["331",0,0],["411",0,45000]]
EXPECTED=("TONG",45000,45000,45000,45000,90000,90000)


def upload(loc, rows, formats=()):
    w=Workbook()
    for row in rows:
        w.active.append(row)
    for name,nf in formats:
        w.active[name].number_format=nf
    with io.BytesIO() as output:
        w.save(output)
        data=output.getvalue()
    w.close()
    if formats:
        with load(data) as fp:
            for address,_ in formats:
                assert fp.active[address].data_type=="d"
    loc.set_input_files({"name":"gia-lap.xlsx","mimeType":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","buffer":data})


def load(data):
    from contextlib import closing
    return closing(load_workbook(io.BytesIO(data),data_only=True))


def run(page, old):
    loc=lambda name:page.locator("#jour-"+name)
    loc("period").fill("2026-07")
    for label,posting,opening,err in [
        ("control",(),(),None),
        ("two-opening-date-cells",(), (("B2","yyyy-mm-dd"),("C5","yyyy-mm-dd")),"(du_no_dau)"),
        ("journal-date",(("F2","yyyy-mm-dd"),),(),"(so_tien)"),
        ("opening-elapsed",(), (("C5","[h]:mm:ss"),),"(du_co_dau)"),
        ("valid-after-errors",(),(),None),
    ]:
        upload(loc("posts"),POSTS,posting)
        upload(loc("accounts"),DEFS,opening)
        loc("run").click()
        if old or err is None:
            expect(loc("export")).to_be_enabled()
            with page.expect_download() as d:
                loc("export").click()
            with load(d.value.path().read_bytes()) as wb:
                assert list(wb["Can doi"].values)[-1]==EXPECTED
        else:
            expect(loc("status")).to_contain_text(err)
            expect(loc("status")).to_contain_text("không dùng ô ngày/giờ")
            expect(loc("export")).to_be_disabled()
            expect(loc("result")).to_be_empty()
        print("PASS",label,"live" if old else "candidate",EXPECTED if old or not err else err)


if __name__=="__main__":
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                            args=["--no-sandbox","--single-process","--disable-gpu"])
        page=b.new_page(accept_downloads=True,viewport={"width":390,"height":820})
        page.goto(sys.argv[1].rstrip("/")+"/journal.html")
        run(page,"--live" in sys.argv)
        b.close()
