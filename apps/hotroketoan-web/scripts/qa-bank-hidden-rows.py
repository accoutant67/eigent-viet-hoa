"""Independent synthetic bank row visibility, with actual XLSX readback."""
import argparse
import functools
import io
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

p=argparse.ArgumentParser(description=__doc__)
p.add_argument("dist",type=Path)
p.add_argument("chromium",type=Path)
p.add_argument("--baseline",action="store_true")
a=p.parse_args()

def xlsx(name, kind, mode):
    w=Workbook()
    s=w.active
    middle="loai" if kind=="balance" else "tham_chieu"
    s.append(["id",middle,"so_tien"])
    s.append(["001","VAO" if kind=="balance" else "CK-A",100000])
    if mode not in ("scoped","blank"):
        s.append(["002","VAO" if kind=="balance" else "CK-B",900000])
    if mode in ("hidden","filter","blank"):
        s.row_dimensions[3].hidden=True
    if mode=="header":
        s.row_dimensions[1].hidden=True
    if mode in ("filter","filter-open"):
        s.auto_filter.ref="A1:C3"
        if mode=="filter":
            s.auto_filter.add_filter_column(0,["001"])
    b=io.BytesIO()
    w.save(b)
    native=load_workbook(io.BytesIO(b.getvalue())).active
    assert native.row_dimensions[3].hidden==(mode in ("hidden","filter","blank"))
    return {"name":name+".xlsx","mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","buffer":b.getvalue()}

server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(SimpleHTTPRequestHandler,directory=str(a.dist.resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=str(a.chromium.resolve()),args=["--no-sandbox","--single-process","--disable-gpu"])
        page=browser.new_page(viewport={"width":390,"height":844},accept_downloads=True)
        base=f"http://127.0.0.1:{server.server_port}"
        external,errors=[],[]
        page.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base+"/") else (external.append(r.request.url),r.abort()))
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(base+"/bank.html")
        def get(k):return page.locator("#bank-"+k)
        def recon(bank,invoice):
            get("source").set_input_files(xlsx("sao-ke","source",bank))
            get("invoices").set_input_files(xlsx("hoa-don","source",invoice))
            get("confirm").check()
            get("run").click()
        def check_output(expected):
            expect(get("export")).to_be_enabled()
            with page.expect_download() as d:
                get("export").click()
            w=load_workbook(io.BytesIO(Path(d.value.path()).read_bytes()),data_only=True)
            values=list(w["Doi chieu"].values)[1:]
            for side in ("SAO_KE","HOA_DON"):
                got=[(r[5],r[6]) for r in values if r[3]==side]
                assert got==expected,(side,got,expected)
        if a.baseline:
            recon("filter","open")
            check_output([("001",100000),("002",900000)])
            print("Before: hidden 900000 was included and exported as matching; visible 100000.")
        else:
            for bank,invoice,line,name in (("filter","open",3,"Sao kê"),("open","hidden",3,"Hóa đơn"),("header","open",1,"Sao kê")):
                recon(bank,invoice)
                expect(get("status")).to_contain_text(f"{name} · dòng Excel {line}")
                expect(get("status")).to_contain_text("đang ẩn")
                expect(get("export")).to_be_disabled()
                expect(get("result")).to_be_empty()
            recon("filter-open","open")
            check_output([("001",100000),("002",900000)])
            recon("scoped","blank")
            check_output([("001",100000)])
            get("balance-start").fill("200000")
            get("balance-end").fill("1200000")
            get("balance-file").set_input_files(xlsx("so-du","balance","hidden"))
            get("balance-confirm").check()
            get("balance-run").click()
            expect(get("balance-status")).to_contain_text("dòng Excel 3")
            expect(get("balance-result")).to_be_empty()
            get("balance-file").set_input_files(xlsx("so-du","balance","open"))
            get("balance-confirm").check()
            get("balance-run").click()
            expect(get("balance-status")).to_contain_text("Khớp số học")
            expect(get("balance-result")).to_contain_text("Cuối kỳ tính lại: 1.200.000 VND")
            print("7 browser scenarios: 3 reconciliation blocks, 2 exact XLSX readbacks, 2 balance controls.")
        assert not external and not errors,(external,errors)
        browser.close()
finally:
    server.shutdown()
