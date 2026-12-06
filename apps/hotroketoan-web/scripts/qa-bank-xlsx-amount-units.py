from pathlib import Path
import io
import os
import sys
from tempfile import TemporaryDirectory
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect
temp = TemporaryDirectory()
os.chdir(temp.name)
base = sys.argv[1].rstrip("/")
def fixture(name, source, amount, fmt="General", balance=False):
    w=Workbook()
    s=w.active
    s.append(["id","loai" if balance else "tham_chieu","so_tien"])
    s.append([source,"VAO" if balance else "CK001",amount])
    s["C2"].number_format=fmt
    w.save(name)
    print(name, load_workbook(name).active["C2"].value,load_workbook(name).active["C2"].number_format)
fixture("statement.xlsx","GD01",1,"0%")
fixture("invoices.xlsx","HD01",1)
fixture("statement_general.xlsx","GD01",1)
fixture("statement_vnd.xlsx","GD02",6500,'[$VND-42A]#,##0')
fixture("invoice_percent.xlsx","HD01",1,"0%")
fixture("statement_usd.xlsx","GD02",6500,'[$$-409]#,##0')
fixture("invoices_usd_compare.xlsx","HD02",6500)
fixture("balance_percent.xlsx","GD01",1,"0%",balance=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox","--disable-dev-shm-usage","--single-process","--disable-gpu"])
    page=browser.new_page(accept_downloads=True)
    page.goto(base+"/bank.html")
    expect(page.locator("#bank-run")).to_be_visible()
    for stem in ["statement_general","statement","statement_usd","invoice_percent","statement_vnd"]:
        page.locator("#bank-source").set_input_files(("statement_general" if stem=="invoice_percent" else stem)+".xlsx")
        page.locator("#bank-invoices").set_input_files("invoice_percent.xlsx" if stem=="invoice_percent" else "invoices_usd_compare.xlsx" if stem in {"statement_usd","statement_vnd"} else "invoices.xlsx")
        page.locator("#bank-confirm").check()
        page.locator("#bank-run").click()
        if stem in {"statement","statement_usd","invoice_percent"}:
            expect(page.locator("#bank-status")).to_contain_text("ô Excel C2")
            expect(page.locator("#bank-status")).to_contain_text("phần trăm hoặc ngoại tệ")
            expect(page.locator("#bank-export")).to_be_disabled()
            print("BLOCKED", stem, page.locator("#bank-status").text_content())
            continue
        expect(page.locator("#bank-export")).to_be_enabled(timeout=4000)
        with page.expect_download() as d: page.locator("#bank-export").click()
        out=load_workbook(io.BytesIO(Path(d.value.path()).read_bytes()),data_only=True)
        result=list(out["Doi chieu"].values)
        print(stem, page.locator("#bank-status").text_content(), result)
        assert [row[6] for row in result[1:]] == ([6500,6500] if stem=="statement_vnd" else [1,1])
        assert all(row[1]=="Khớp 1–1" for row in result[1:])
    page.locator("#bank-balance-start").fill("1000")
    page.locator("#bank-balance-end").fill("1001")
    page.locator("#bank-balance-file").set_input_files("balance_percent.xlsx")
    page.locator("#bank-balance-confirm").check()
    page.locator("#bank-balance-run").click()
    expect(page.locator("#bank-balance-status")).to_contain_text("phần trăm hoặc ngoại tệ")
    expect(page.locator("#bank-balance-result")).to_be_empty()
    print("BLOCKED balance_percent", page.locator("#bank-balance-status").text_content())
    browser.close()
