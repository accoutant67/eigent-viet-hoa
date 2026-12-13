"""Verify browser raw B01a Excel intake, independent known numeric oracle, and download."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from subprocess import run
from sys import argv
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

own=Path(__file__).resolve().parents[1]/"dist"
stage=Path(argv[1]).resolve()
blank=Path(argv[2]).resolve()
chrome=argv[3]

class Server(SimpleHTTPRequestHandler):
    def translate_path(self,p):
        from urllib.parse import urlsplit
        n=urlsplit(p).path.lstrip("/")
        if Path(n).name==n and (own/n).is_file():
            return str(own/n)
        return super().translate_path(p)
    def log_message(*_):pass

server=ThreadingHTTPServer(("127.0.0.1",0),lambda *a,**k:Server(*a,directory=str(stage),**k))
Thread(target=server.serve_forever,daemon=True).start()
url="http://127.0.0.1:"+str(server.server_port)
with TemporaryDirectory() as work, sync_playwright() as p:
    path=Path(work)
    run(["node",str(Path(__file__).with_name("b01a-fixture.cjs")),
         str(stage/"mst-vendor"/"xlsx.full.min.js"),str(blank),work],check=True)
    template=load_workbook(path/"good.xlsx",read_only=True,data_only=True)
    assert template["01"]["R66"].value==600_000_000 and template["01"]["W66"].value==500_000_000
    assert template["01"]["R40"].value==130_000_000
    template.close()
    browser=p.chromium.launch(executable_path=chrome,args=["--no-sandbox","--single-process","--disable-gpu"])
    page=browser.new_page(viewport={"width":390,"height":844},accept_downloads=True)
    errors=[]; external=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: external.append(r.url) if not r.url.startswith(url+"/") else None)
    page.goto(url+"/kiem-b01a-htkk.html")
    el=lambda n:page.locator("#b01-"+n)
    def check(file, expected, out=False, mst="0123456701", at="2025-12-31"):
        el("file").set_input_files(file)
        el("tax").fill(mst);el("date").fill(at)
        expect(el("save")).to_be_disabled()
        el("run").click()
        expect(el("status")).to_contain_text(expected)
        print("PASS",file.name,el("status").inner_text())
        if not out:
            expect(el("save")).to_be_disabled()
            return
        expect(el("save")).to_be_enabled()
        with page.expect_download() as dl:el("save").click()
        dest=path/(file.stem+"-review.xlsx")
        dl.value.save_as(dest)
        return load_workbook(dest,data_only=True)
    w=check(path/"good.xlsx","Không thấy sai lệch trong 22",True)
    got={v[0]:v[2:8] for v in list(w["SoLieu"].values)[1:]}
    assert got["110"][:5]==(120_000_000,130_000_000,"N40","W40","R40")
    assert got["200"][:6]==(500_000_000,600_000_000,"N66","W66","R66","Công thức đã lưu")
    assert got["300"][:2]==(150_000_000,200_000_000)
    assert got["400"][:2]==(350_000_000,400_000_000)
    assert got["500"][:2]==(500_000_000,600_000_000)
    assert dict(list(w["PhamVi"].values))["Sao kê"]=="Chưa kiểm"
    assert dict(list(w["PhamVi"].values))["Đường dẫn worksheet"]=="xl/worksheets/sheet1.xml"
    assert "Không thấy sai lệch" in el("status").inner_text()
    assert w["SoLieu"]["C2"].data_type=="n"
    w.close()
    w=check(path/"offset.xlsx","Có 2 phép kiểm lệch",True)
    bad=[x for x in list(w["PhepKiem"].values)[1:] if x[5]=="Cần rà"]
    assert [(x[1],x[4]) for x in bad]==[("Kiểm tổng [200]",1),("Kiểm tổng [500]",1)]
    assert all("sheet1.xml!R" in x[6] for x in bad)
    w.close()
    for mode,label in [
      ("formula","công thức khác khung"),("different-form","bố cục B01a-DNN"),
      ("unit","ô T36"),("wrong-date","không khớp ô J3"),("blank","chỗ giữ chỗ"),
      ("raw-date","Ô R40 thiếu giá trị"),("no-cache","Ô R66 thiếu giá trị"),
      ("stale-mst","ô G8 chưa khớp nguồn Header"),("duplicate-code","Trùng mã"),("shift-child","không đúng tại ô N54")]:
        check(path/(mode+".xlsx"),label)
    check(path/"good.xlsx","không khớp ô G8",mst="1234567890")
    check(blank,"Chỉ đọc bản Excel .xlsx")
    assert page.evaluate("document.documentElement.scrollWidth")==390
    assert not errors and not external,(errors,external)
    browser.close()
server.shutdown()
print("14 XLSX and unsupported XLS browser cases, 2 actual exports independently reopened; 390px and no external requests.")
