from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import io
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet,directory=Path(sys.argv[1]).resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{srv.server_port}"
old = "--baseline" in sys.argv
with TemporaryDirectory() as d, sync_playwright() as p:
    root = Path(d)
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox","--single-process","--disable-gpu"])
    page = browser.new_page(viewport={"width":390,"height":840}, accept_downloads=True)
    errors, remote = [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request",lambda r: remote.append(r.url) if not r.url.startswith(base+"/") else None)
    page.goto(base+"/tndn-tam-nop-2025.html")
    expect(page.get_by_role("heading", name="Đối chiếu tạm nộp TNDN 2025")).to_be_visible()
    assert page.locator("body").evaluate("(x) => x.scrollWidth <= innerWidth")
    def template(id, name):
        with page.expect_download() as evt:
            page.locator(id).click()
        path=root/name; evt.value.save_as(path)
        return path
    l0=template("#model-assessment","frame_assessment.xlsx")
    l1=template("#model-receipts","frame_receipts.xlsx")
    l2=template("#model-empty","frame_zero.xlsx")
    def fill_blank(frame, target, rows, permitted):
        w=load_workbook(frame); sh=w.active
        assert len(w.worksheets)==1 and sh.freeze_panes=="A2"
        actual={c.coordinate:c.value for row in sh.iter_rows(min_row=2) for c in row if c.value is not None}
        assert actual==permitted, actual
        assert sh["A3"].border.bottom.style=="thin"
        assert sh["A3"].number_format=="@" and sh["C3"].number_format=="General"
        for i,row in enumerate(rows,2):
            for j,value in enumerate(row,1): sh.cell(i,j,value)
        dest=root/target;w.save(dest);return dest
    # Independent test fixture only; not embedded in customer download.
    src=['0007','CIT-2025',2025,'QUYET-TOAN']
    txn=['0007','CIT-2025',2025,'SO-TIEN','2026-02-03']
    assessment=fill_blank(l0,"assessment.xlsx",[src+[100000000]],{})
    receipts=fill_blank(l1,"receipts.xlsx",[txn+['Q1-Q3','credited','2025-10-30',60000000,'CT-P1'],
       txn+['Q4','credited','2026-02-02',20000000,'CT-P2']],{})
    empty=fill_blank(l2,"verified_zero.xlsx",[txn+[None,'none',None,None,None]],{'G2':'none'})
    bad_empty=fill_blank(l2,"unconfirmed_zero.xlsx",[],{'G2':'none'})
    def mutate(file, target, addr, value=None, fmt=None):
        w=load_workbook(file)
        if value is not None: w.active[addr].value=value
        if fmt: w.active[addr].number_format=fmt
        dest=root/target;w.save(dest);return dest
    timely=mutate(receipts,"timely.xlsx","H3","2026-01-30")
    wrongyear=mutate(receipts,"wrongyear.xlsx","C3",2024)
    wrongunit=mutate(receipts,"wrongunit.xlsx","I3",fmt="0%")
    dup=mutate(receipts,"duplicate.xlsx","J3","CT-P1")
    def load(b, asof="2026-02-03"):
        page.locator("#assessment").set_input_files(assessment)
        page.locator("#receipts").set_input_files(b)
        page.locator("#asof").fill(asof)
        page.locator("#confirmed").check()
        page.locator("#calculate").click()
    def reopen(expected):
        expect(page.locator("#formats")).to_be_visible()
        with page.expect_download() as evt:
            page.locator("#save").click()
        name=evt.value.suggested_filename
        assert name.endswith("KHONG-NOP.xlsx")
        book=load_workbook(io.BytesIO(Path(evt.value.path()).read_bytes()),data_only=True)
        summary=dict(list(book["Doi chieu"].values)[1:])
        assert {k:summary[k] for k in expected}==expected
        assert all(type(summary[k]) is int for k in expected)
        assert book["Pham vi"]["A2"].value=="Không dùng nộp"
        for sh in book.worksheets:
            assert sh.freeze_panes=="A2" and sh["B3"].border.bottom.style=="thin"
        assert book["Doi chieu"]["B3"].number_format=="#,##0"
        book.close()
    load(receipts);reopen({"Ngưỡng tạm nộp 80%":80000000,"Đã nộp có hiệu lực tại hạn":60000000,
        "Thiếu so với ngưỡng tại hạn":20000000,"Thuế gốc còn phải nộp đến ngày chốt":20000000})
    for file, phrase in [(wrongunit,"cột so_tien"),(wrongyear,"cùng đơn vị, nghĩa vụ, năm 2025"),(dup,"Chứng từ nộp đã được ghi")]:
        load(file);expect(page.locator("#status")).to_contain_text(phrase)
        expect(page.locator("#formats")).to_be_hidden();expect(page.locator("#data")).to_be_empty()
    load(timely);reopen({"Đã nộp có hiệu lực tại hạn":80000000,"Thiếu so với ngưỡng tại hạn":0})
    # Exact downloaded frames, synthetic mutations. Hiding a payment cannot act
    # as a decision to include or exclude; the reviewer must see the full source.
    def hide(file, label, row):
        w=load_workbook(file)
        w.active.row_dimensions[row].hidden=True
        out=root/label
        w.save(out)
        return out
    hidden_receipt=hide(timely,"chung_tu_hang_3_an.xlsx",3)
    hidden_assessment=hide(assessment,"quyet_toan_hang_2_an.xlsx",2)
    hidden_header=hide(timely,"chung_tu_tieu_de_an.xlsx",1)
    hidden_blank=hide(timely,"chung_tu_hang_trong_an.xlsx",7)
    if old:
        load(hidden_receipt)
        reopen({"Đã nộp có hiệu lực tại hạn":80000000,"Thiếu so với ngưỡng tại hạn":0})
        print("BUG: after hiding receipt row 3 with 20m, exported 80m and zeros shortfall; visible source 60m, gap 20m. Scope not disclosed.")
    else:
        old_assessment=assessment
        for book, expected in [(hidden_receipt,"ChungTu!3"),(hidden_header,"ChungTu!1"),(hidden_assessment,"QuyetToan!2")]:
            if book==hidden_assessment: assessment=hidden_assessment
            load(timely if book==hidden_assessment else book)
            expect(page.locator("#status")).to_contain_text(expected)
            expect(page.locator("#status")).to_contain_text("Hiện đầy đủ")
            expect(page.locator("#formats")).to_be_hidden()
            expect(page.locator("#data")).to_be_empty()
            assessment=old_assessment
            print("HOLD",expected)
    load(hidden_blank)
    reopen({"Đã nộp có hiệu lực tại hạn":80000000,"Thiếu so với ngưỡng tại hạn":0})
    print("CONTROL hidden truly blank row; visible 60m+20m unchanged.")
    load(timely)
    page.locator("#asof").fill("2026-02-04")
    expect(page.locator("#formats")).to_be_hidden();expect(page.locator("#confirmed")).not_to_be_checked()
    load(bad_empty);expect(page.locator("#formats")).to_be_hidden()
    expect(page.locator("#status")).not_to_contain_text("Đã đối chiếu nội bộ")
    load(empty);reopen({"Đã nộp có hiệu lực tại hạn":0,"Thiếu so với ngưỡng tại hạn":80000000,
                       "Thuế gốc còn phải nộp đến ngày chốt":100000000})
    assert not errors and not remote,(errors,remote)
    browser.close()
print("390 px: 3 downloads reopened, 4 invalid workbooks blocked plus new real blank frames, changing cutoff cancels old result; zero external requests")
