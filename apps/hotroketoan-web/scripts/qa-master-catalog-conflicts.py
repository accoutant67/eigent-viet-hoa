"""Chromium A/B for catalog source audit; all input data synthetic."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright

GIO=("HANG","Gioăng","cái","","")
ENTITY=("PHAP_NHAN","Đơn vị giả A","","0000000001","")
A=("HANG","Vít thép","cái","","00123")
B=("HANG","Bu lông","cái","","00123")
C=(*ENTITY[:-1],"0007")


def book(name,rows):
    w=Workbook()
    w.active.append(("loai","ten","don_vi","mst","ma"))
    for row in rows:
        w.active.append(row)
    buff=BytesIO()
    w.save(buff)
    return {"name":name+".xlsx","mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "buffer":buff.getvalue()}


def verify(page,root,candidate):
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):
            pass
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=root))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        page.goto(f"http://127.0.0.1:{server.server_port}/master-data.html")
        page.locator("#master-input").set_input_files(book("input",[GIO,ENTITY,(*A[:-1],"")]))
        for conflict in (True,False):
            catalog=[A,B if conflict else (*B[:-1],"00124"),C]
            page.locator("#master-approved").set_input_files(book("approved",catalog))
            assert page.locator("#master-export").is_disabled()
            page.locator("#master-run").click()
            with page.expect_download() as out:
                page.locator("#master-export").click()
            w=load_workbook(BytesIO(out.value.path().read_bytes()))
            s=w["SoatXet"]
            hits=[r for r in s.values if r[0]=="Danh mục đã duyệt"]
            expected=2 if conflict and candidate else 0
            status=page.locator("#master-status").inner_text()
            assert f"{expected} lỗi riêng trong danh mục" in status,status
            assert len(hits)==expected and (not hits or [(r[1],r[8]) for r in hits]==
                                            [(2,"CATALOG_CODE_CONFLICT"),(3,"CATALOG_CODE_CONFLICT")])
            assert s["G2"].value.startswith("HH-") and s["F3"].value=="0000000001" and s["F3"].data_type=="s"
            assert s["G3"].value=="0007" and s["G3"].data_type=="s"
            assert s["I4"].value==("CATALOG_CODE_CONFLICT" if conflict else "EXACT_APPROVED")
            assert s["G4"].value in ((None,"") if conflict else ("00123",))
            print("candidate" if candidate else "live replay",conflict,status,[r[1] for r in hits])
            w.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__=="__main__":
    p=ArgumentParser(description=__doc__)
    for k in ("browser","live","candidate"):
        p.add_argument(k,type=Path)
    a=p.parse_args()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=str(a.browser.resolve()),args=["--no-sandbox","--single-process","--disable-gpu"])
        page=b.new_page(viewport={"width":390,"height":840},accept_downloads=True)
        verify(page,a.live.resolve(),False)
        verify(page,a.candidate.resolve(),True)
        b.close()
