"""Chromium + actual XLSX download/readback for a stale payroll file read."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread

from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright

HEAD = ("ma_nv","ky_luong","luong_co_ban","phu_cap","bao_hiem","thue_khau_tru","khau_tru_khac","thuc_nhan_khai_bao")


def upload(name, code, period, amount):
    w = Workbook()
    w.active.title = "BangLuong"
    w.active.append(HEAD)
    w.active.append((code,period,amount,0,0,0,0,amount))
    b = BytesIO()
    w.save(b)
    return {"name":name,"mimeType":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","buffer":b.getvalue()}


def result(page):
    assert "2026-12" in page.locator("#payroll-status").inner_text()
    assert "1 khớp" in page.locator("#payroll-status").inner_text()
    with page.expect_download() as download:
        page.locator("#payroll-save").click()
    d = download.value
    assert d.suggested_filename == "doi_chieu_luong_2026-12.xlsx"
    book = load_workbook(BytesIO(Path(d.path()).read_bytes()))
    s = book["DoiChieu"]
    assert (s["B2"].data_type,s["B2"].value,s["C2"].value) == ("s","0002","2026-12")
    assert (s["M2"].data_type,s["M2"].value,s["M3"].value) == ("n",4000000,4000000)
    assert s["B4"].value is None
    book.close()


def test(b, url, fail):
    p = b.new_page(viewport={"width":390,"height":844},accept_downloads=True)
    p.add_init_script("""const old = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function() {
        if (this.name !== 'nov-slow.xlsx') return old.call(this);
        return new Promise((resume, reject) => {
            window.releaseNov = fail => {
                if (fail) reject(new Error('Synthetic read failure'));
                else old.call(this).then(resume, reject);
            };
        });
    };""")
    p.goto(url+"/payroll.html")
    p.evaluate("""() => { const el = document.getElementById('payroll-run');
        const run = el.onclick; el.onclick = e => { window.runningPayroll = run.call(el,e); }; }""")
    def start(period, payload):
        p.locator("#payroll-period").fill(period)
        p.locator("#payroll-file").set_input_files(payload)
        p.locator("#payroll-confirm").check()
        p.locator("#payroll-run").click()
    start("2026-11", upload("nov-slow.xlsx","001","2026-11",9000000))
    p.wait_for_function("typeof window.releaseNov === 'function'")
    p.evaluate("() => { window.stalePayroll = window.runningPayroll; }")
    start("2026-12", upload("dec.xlsx","0002","2026-12",4000000))
    result(p)
    p.evaluate("fail => { window.releaseNov(fail); }",fail)
    p.evaluate("() => window.stalePayroll")
    result(p)
    p.close()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=argv[2]))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as q:
            for fail in (False,True):
                browser = q.chromium.launch(executable_path=argv[1],args=["--no-sandbox","--single-process","--disable-gpu"])
                test(browser,f"http://127.0.0.1:{server.server_port}",fail)
                print("PASS stale error" if fail else "PASS stale success")
                browser.close()
    finally:
        server.shutdown()
