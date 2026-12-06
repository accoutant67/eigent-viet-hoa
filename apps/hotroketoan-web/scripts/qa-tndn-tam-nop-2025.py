import io
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1].rstrip("/")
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
    assessment=template("#model-assessment","assessment.xlsx")
    receipts=template("#model-receipts","receipts.xlsx")
    empty=template("#model-empty","verified_zero.xlsx")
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
        assert book["Pham vi"]["A1"].value=="Không dùng nộp"
    load(receipts);reopen({"Ngưỡng tạm nộp 80%":80000000,"Đã nộp có hiệu lực tại hạn":60000000,
        "Thiếu so với ngưỡng tại hạn":20000000,"Thuế gốc còn phải nộp đến ngày chốt":20000000})
    for file, phrase in [(wrongunit,"cột so_tien"),(wrongyear,"cùng đơn vị, nghĩa vụ, năm 2025"),(dup,"Chứng từ nộp đã được ghi")]:
        load(file);expect(page.locator("#status")).to_contain_text(phrase)
        expect(page.locator("#formats")).to_be_hidden();expect(page.locator("#data")).to_be_empty()
    load(timely);reopen({"Đã nộp có hiệu lực tại hạn":80000000,"Thiếu so với ngưỡng tại hạn":0})
    page.locator("#asof").fill("2026-02-04")
    expect(page.locator("#formats")).to_be_hidden();expect(page.locator("#confirmed")).not_to_be_checked()
    load(empty);reopen({"Đã nộp có hiệu lực tại hạn":0,"Thiếu so với ngưỡng tại hạn":80000000,
                       "Thuế gốc còn phải nộp đến ngày chốt":100000000})
    assert not errors and not remote,(errors,remote)
    browser.close()
print("390 px: 3 downloads reopened, 3 invalid workbooks blocked, changing cutoff cancels old result; zero external requests")
