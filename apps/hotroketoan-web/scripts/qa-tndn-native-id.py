"""Synthetic Chromium A/B; exact public asset replay and candidate native XLSX."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

DATE="2025-04-03"
HEADER=("ngay","ma_ban_ghi","nhom","so_tien","tham_chieu_chung_tu")
BASE=[
 (DATE,"0007","doanh_thu",5_000_000,"HD-SAME"),
 (DATE,"CP1","chi_phi",1_000_000,"CT-C1"),
 (DATE,"DT","dieu_chinh_tang_da_xac_minh",0,"DC-T"),
 (DATE,"DG","dieu_chinh_giam_da_xac_minh",0,"DC-G"),
 (DATE,"LO","lo_duoc_chuyen_da_xac_minh",0,"LO-0"),
]
ADJ="Chênh lệch sau điều chỉnh đã xác minh"
AFTER="Chênh lệch tham khảo sau lỗ đã xác minh"


def xlsx(mode):
    w=Workbook()
    w.active.append(HEADER)
    for i,row in enumerate(BASE):
        w.active.append(row)
        if i==0 and mode!="clean":
            sid={"numeric_mask":7,"duplicate_text":"0007","distinct_text":"7"}[mode]
            w.active.append((DATE,sid,"doanh_thu",5_000_000,"HD-OTHER" if mode=="distinct_text" else "HD-SAME"))
            if mode=="numeric_mask":
                w.active["B3"].number_format="0000"
    b=BytesIO()
    w.save(b)
    return {"name":mode+".xlsx","mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "buffer":b.getvalue()}


def result(page,selector):
    with page.expect_download() as event:
        page.locator(selector).click()
    b=load_workbook(BytesIO(event.value.path().read_bytes()))
    rows=list(b["KetQua"].values)
    b.close()
    return rows


def verify(page,root,candidate):
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):
            pass
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=root))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        page.goto(f"http://127.0.0.1:{server.server_port}/tndn.html")
        page.locator("#tndn-year").fill("2025")
        for mode in ("distinct_text","numeric_mask","duplicate_text","clean"):
            page.locator("#tndn-file").set_input_files(xlsx(mode))
            expect(page.locator("#tndn-summary")).to_be_disabled()
            page.locator("#tndn-verify").check()
            page.locator("#tndn-run").click()
            vals={r[0]:r[1:] for r in result(page,"#tndn-summary")}
            ledger=result(page,"#tndn-trace")
            if mode=="clean":
                amt,held=4_000_000,0
                assert ledger[1][3]=="0007"
            elif mode=="duplicate_text":
                amt,held=None,2
                assert [r[7] for r in ledger[1:3]]==["CAN_RA","CAN_RA"]
            elif mode=="numeric_mask" and candidate:
                amt,held=None,1
                assert ledger[2][7]=="CAN_RA" and "Ô B3 (ma_ban_ghi)" in ledger[2][9]
                assert vals["Doanh thu nguồn"][0] in (5_000_000,"5000000")
            else:
                amt,held=9_000_000,0
                assert [r[3] for r in ledger[1:3]]==["0007","7"]
            acceptable=(None,"") if amt is None else (amt,str(amt))
            assert vals[ADJ][0] in acceptable and vals[AFTER][0] in acceptable,(mode,vals)
            assert vals["Dòng cần rà"][1] in (held,str(held)),(mode,vals)
            print("candidate" if candidate else "live replay",mode,vals[ADJ][0],held)
    finally:
        server.shutdown()
        server.server_close()


if __name__=="__main__":
    cli=ArgumentParser(description=__doc__)
    for k in ("browser","live","candidate"):
        cli.add_argument(k,type=Path)
    a=cli.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=str(a.browser.resolve()),args=["--no-sandbox","--single-process","--disable-gpu"])
        page=browser.new_page(viewport={"width":390,"height":840},accept_downloads=True)
        verify(page,a.live.resolve(),False)
        verify(page,a.candidate.resolve(),True)
        browser.close()
