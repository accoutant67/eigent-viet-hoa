"""Two same-date native XLSX orders; verify actual workbook and exported provenance."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread

from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright

OPEN = [("ma_hang","don_vi","ton_dau","ton_cuoi_doi_chieu"),
        ("0042","kg",2,3),("0005","kg",10,11)]
MOVES = [("ngay","so_ct","dong","ma_hang","don_vi","loai","so_luong"),
         ("2026-11-12","PN-0001",1,"0042","kg","NHAP",3),
         ("2026-11-12","PX-0002",1,"0042","kg","XUAT",2.5),
         ("2026-11-13","PN-0003",1,"0005","kg","NHAP",1)]


def excel(name, rows):
    w=Workbook()
    for row in rows: w.active.append(row)
    out=BytesIO()
    w.save(out)
    return {"name":name,"mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","buffer":out.getvalue()}


def exercise(page, url, candidate):
    page.goto(url+"/inventory.html")
    if candidate:
        assert page.locator("#inv-source-order").is_visible()
        assert "thứ tự dòng Excel" in page.locator("#inv-source-order").inner_text()
    for reverse in (False,True):
        moves=[MOVES[0],MOVES[2],MOVES[1],MOVES[3]] if reverse else MOVES
        page.locator("#inv-period").fill("2026-11")
        page.locator("#inv-opening").set_input_files(excel("opening.xlsx",OPEN))
        page.locator("#inv-moves").set_input_files(excel("moves.xlsx",moves))
        page.locator("#inv-run").click()
        with page.expect_download() as d:
            page.locator("#inv-save").click()
        dl=d.value
        assert dl.suggested_filename=="Doi-chieu-kho-2026-11.xlsx"
        w=load_workbook(BytesIO(Path(dl.path()).read_bytes()))
        sh=w["NhapXuatTon"]
        items={r[0]:(r[5],r[7],r[8]) for r in list(sh.values)[1:]}
        assert items["0005"]==(11,0,"Khớp"),items
        if reverse:
            assert items["0042"]==(None,None,"Giữ để rà"),items
            assert any(r[1]==2 and r[2]=="0042" and "Tồn chạy âm" in r[3] for r in list(w["CanRa"].values)[1:])
        else:
            assert items["0042"]==(2.5,-.5,"Chênh"),items
            assert [r[8] for r in list(w["DongDaTinh"].values)[1:] if r[4]=="0042"]==[5,2.5]
        if candidate:
            order=dict(w["PhamVi"].values)["Thứ tự cùng ngày"]
            assert "Theo dòng Excel" in order and "không suy giờ" in order
        w.close()
        print("PASS", "issue first" if reverse else "receipt first")


if __name__=="__main__":
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=argv[2]))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=argv[1],args=["--no-sandbox","--single-process","--disable-gpu"])
            page=browser.new_page(viewport={"width":390,"height":844},accept_downloads=True)
            exercise(page,f"http://127.0.0.1:{server.server_port}",len(argv)<4 or argv[3]!="baseline")
            browser.close()
    finally:
        server.shutdown()
