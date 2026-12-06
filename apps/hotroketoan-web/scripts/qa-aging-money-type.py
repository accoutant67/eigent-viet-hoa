"""Exercise date-formatted amounts from synthetic OOXML to Chromium to downloaded XLSX."""
from datetime import date
from io import BytesIO
import argparse
import os
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

def source(payment, kind):
    w=Workbook()
    s=w.active
    if payment:
        s.append(['id_khoan_thu','id_cong_no','ngay_thu','so_da_thu'])
        s.append(['0002','0001','2025-12-14',8000]);addr='D2'
    else:
        s.append(['id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu'])
        s.append(['0001','0007','2025-11-28','2025-12-06',120000]);addr='E2'
    if kind=='date':s[addr]=date(2023,3,15)
    elif kind=='elapsed':s[addr]=1;s[addr].number_format='[h]:mm'
    f=BytesIO();w.save(f)
    return {'name':('thu' if payment else 'no')+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':f.getvalue()}

def submit(p, invoice='regular', payment='regular'):
    p.locator('#aging-invoices').set_input_files(source(False,invoice))
    p.locator('#aging-payments').set_input_files(source(True,payment))
    p.locator('#aging-date').fill('2025-12-31')
    p.locator('#aging-confirm').check()
    p.locator('#aging-run').click()
    expect(p.locator('#aging-status')).not_to_have_text('Chưa kiểm.')

def amounts(p):
    with p.expect_download() as d:p.locator('#aging-export').click()
    with open(d.value.path(),'rb') as f:b=load_workbook(BytesIO(f.read()),data_only=True)
    w=b['Pham vi'];values={r[0]:r[1] for r in w.values}
    return tuple(int(values[v]) for v in ('Phải thu','Đã thu','Còn phải thu'))

def main():
    a=argparse.ArgumentParser();a.add_argument('candidate');a.add_argument('--prior');p=a.parse_args()
    with sync_playwright() as s:
        browser=s.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-gpu','--single-process'])
        page=browser.new_page(accept_downloads=True)
        if p.prior:
            page.goto(p.prior)
            submit(page,'date')
            assert amounts(page)==(45000,8000,37000)
            submit(page,payment='date')
            assert amounts(page)==(120000,45000,75000)
            print('Public replay: invoice date treated as 45,000 due; receipt date treated as 45,000 collected.')
        page.goto(p.candidate)
        submit(page)
        assert amounts(page)==(120000,8000,112000)
        for inv,pay,cell in [('date','regular','E2'),('regular','date','D2'),('elapsed','regular','E2'),('regular','elapsed','D2')]:
            submit(page,inv,pay)
            expect(page.locator('#aging-status')).to_contain_text('tại ô '+cell+' đang có định dạng ngày/giờ')
            expect(page.locator('#aging-export')).to_be_disabled()
            assert page.locator('#aging-result ul').count()==0
            submit(page)
            assert amounts(page)==(120000,8000,112000)
        print('Candidate: blocked 4 native dates/durations with exact cells; valid XLSX each time returns 112,000 outstanding.')
        browser.close()

if __name__=='__main__':main()
