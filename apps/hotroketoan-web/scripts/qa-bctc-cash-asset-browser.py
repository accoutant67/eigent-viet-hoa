"""Chromium + openpyxl independent synthetic Excel smoke for /kiem-bctc.html."""
import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
from sys import argv

from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

OWN = Path(__file__).resolve().parents[1] / "dist"
STAGE = Path(argv[1]).resolve()
CHROME = argv[2]
M = 1_000_000
SCOPE = ("DEMO-ENTITY","2025-01-01","2025-12-31","VND","00011","11211")
H_SCOPE = ["don_vi","tu_ngay","den_ngay","tien_te","ma_tai_khoan_ngan_hang","tk_nhat_ky"]
H_T = ["ma","dau_ky","cuoi_ky"]
H_J = ["ngay","chung_tu","dong","tk_no","tk_co","so_tien","ma_sao_ke"]
H_B = ["ngay","ma_sao_ke","chieu","so_tien"]
T = [("TAI_SAN",500*M,620*M),("NO_PHAI_TRA",200*M,210*M),("VON_CHU",300*M,410*M),
     ("TIEN_VA_TUONG_DUONG",120*M,195*M),("TIEN_GUI_TK_KIEM",100*M,155*M)]
J = [("2025-01-04","CT-01",1,"11211","131",70*M,"0007"),
     ("2025-06-30","CT-02",1,"331","11211",10*M,"7"),
     ("2025-10-31","CT-03",1,"6422","11211",5*M,"009"),
     ("2025-10-31","CT-04",1,"156","331",33*M,"")]
B = [("2025-01-04","0007","VAO",70*M),("2025-06-30","7","RA",10*M),("2025-10-31","009","RA",5*M)]

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self, value):
        from urllib.parse import urlsplit
        n = urlsplit(value).path.lstrip("/")
        if Path(n).name == n and (OWN/n).is_file():
            return str(OWN/n)
        return super().translate_path(value)
    def log_message(*args): pass

def write(d,name,tables,scope=SCOPE):
    w=Workbook()
    w.active.title="PhamVi"
    w.active.append(H_SCOPE)
    w.active.append(scope)
    for title,header,rows in tables:
        s=w.create_sheet(title)
        s.append(header)
        for row in rows:
            s.append(row)
    f=d/(name+".xlsx")
    w.save(f)
    return f

def load_inputs(d, suffix, t=T, j=J, b=B, close=155*M, scope=SCOPE):
    return [write(d,suffix+"-report",[("TamDoiChieu",H_T,t)]),
            write(d,suffix+"-journal",[("NhatKy",H_J,j)]),
            write(d,suffix+"-bank",[("SoDu",["dau_ky","cuoi_ky"],[(100*M,close)]),("SaoKe",H_B,b)],scope)]

httpd=ThreadingHTTPServer(("127.0.0.1",0), lambda *a,**k: Handler(*a,directory=str(STAGE),**k))
Thread(target=httpd.serve_forever,daemon=True).start()
url="http://127.0.0.1:"+str(httpd.server_port)

with TemporaryDirectory() as tmp, sync_playwright() as p:
    d=Path(tmp)
    browser=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox","--single-process","--disable-gpu"])
    page=browser.new_page(viewport={"width":390,"height":844},accept_downloads=True)
    errors=[]; external=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: external.append(r.url) if not r.url.startswith(url+"/") else None)
    page.goto(url+"/kiem-bctc.html")
    loc=lambda id:page.locator("#"+id)
    assert page.evaluate("document.documentElement.scrollWidth")==390
    for role, names in (("report",["TamDoiChieu","PhamVi"]),("journal",["NhatKy","PhamVi"]),("bank",["SoDu","SaoKe","PhamVi"])):
        with page.expect_download() as dl:loc(role+"-blank").click()
        f=d/(role+"-blank.xlsx");dl.value.save_as(f)
        w=load_workbook(f)
        assert w.sheetnames==names and w['PhamVi'].max_row==1
        if role=="report":
            assert all(x[1:]==(None,None) for x in list(w["TamDoiChieu"].values)[1:])
        w.close()

    def review(inputs,text,export,save_name=None):
        for r,f in zip(("report","journal","bank"),inputs):
            loc(r+"-file").set_input_files(f)
        expect(loc("check-save")).to_be_disabled()
        expect(loc("scope-confirm")).not_to_be_checked()
        loc("scope-confirm").check()
        loc("check-run").click()
        expect(loc("check-status")).to_contain_text(text)
        if not export:
            expect(loc("check-save")).to_be_disabled();return None
        expect(loc("check-save")).to_be_enabled()
        with page.expect_download() as dl:loc("check-save").click()
        f=d/(save_name+".xlsx");dl.value.save_as(f)
        return load_workbook(f,data_only=True)
    w=review(load_inputs(d,"good"),"Không thấy sai lệch",True,"good-out")
    rows=list(w["TongHoa"].values)[1:]; tx=list(w["GiaoDich"].values)[1:]
    assert len(rows)==12 and all(r[0]=="Khớp" for r in rows)
    assert [r[2:5] for r in rows if r[1].startswith("Tiền gửi BCTC khớp")]==[(100*M,100*M,0),(155*M,155*M,0)]
    assert [r[0] for r in tx]==["0007","7","009"] and all(r[1]=="Khớp 1–1" for r in tx)
    assert w["GiaoDich"]["F2"].data_type=="n" and w["GiaoDich"]["A2"].data_type=="s"
    assert w["GiaoDich"]["C2"].value.endswith("dòng 2")
    w.close()
    for i,(begin,end) in enumerate([(501*M,195*M),(120*M,620*M+1),(501*M,620*M+1)],1):
        t=[("TIEN_VA_TUONG_DUONG",begin,end) if r[0]=="TIEN_VA_TUONG_DUONG" else r for r in T]
        count=2 if i==3 else 1
        w=review(load_inputs(d,f"over-{i}",t=t),f"Có {count} sai lệch",True,f"over-out-{i}")
        alerted=[r for r in list(w["TongHoa"].values)[1:] if r[0]=="Cần rà"]
        assert len(alerted)==count
        assert all("vượt tổng tài sản" in r[1] and "dòng 5" in r[5] and "dòng 2" in r[5] for r in alerted),alerted
        assert [r[4] for r in alerted]==([1*M] if i==1 else [1] if i==2 else [1*M,1])
        assert all(r[1]=="Khớp 1–1" for r in list(w["GiaoDich"].values)[1:])
        w.close()
    shift=[B[0],(*B[1][:3],5*M),(*B[2][:3],10*M)]
    w=review(load_inputs(d,"shift",b=shift),"Có 2 sai lệch",True,"shift-out")
    assert all(r[0]=="Khớp" for r in list(w["TongHoa"].values)[1:])
    assert [r[0] for r in list(w["GiaoDich"].values)[1:] if r[1]=="Lệch số tiền"]==["7","009"]
    w.close()
    t=[(T[0][0],T[0][1],T[0][2]+1),*T[1:]]
    w=review(load_inputs(d,"false-balance",t=t),"Có 1 sai lệch",True,"false-out")
    assert [r[4] for r in list(w["TongHoa"].values)[1:] if r[0]=="Cần rà"]==[1]
    w.close()
    w=review(load_inputs(d,"wrong-end",close=152*M),"Có 2 sai lệch",True,"wrong-end-out")
    assert [r[4] for r in list(w["TongHoa"].values)[1:] if r[0]=="Cần rà"]==[3*M,-3*M]
    w.close()
    review(load_inputs(d,"wrong-entity",scope=("OTHER",*SCOPE[1:])),"không trùng PhamVi",False)
    review(load_inputs(d,"wrong-period",scope=(*SCOPE[:2],"2025-11-30",*SCOPE[3:])),"không trùng PhamVi",False)
    review(load_inputs(d,"numeric-id",b=[B[0],(B[1][0],7,B[1][2],B[1][3]),B[2]]),"dạng Văn bản",False)
    review(load_inputs(d,"missing",t=T[:-1]),"thiếu chỉ tiêu",False)
    review(load_inputs(d,"dup",b=B+[B[-1]]),"không hợp lệ/trùng",False)
    review(load_inputs(d,"outside",j=[("2026-01-01",*J[0][1:]),*J[1:]]),"không thuộc kỳ kiểm",False)
    assert not errors and not external, (errors,external)
    browser.close()
httpd.shutdown()
print("BCTC/Journal/Bank: 13 real XLSX browser cases + 3 blank downloads, 7 reports reopened, no external requests; 390px")
