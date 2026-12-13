"""Actual XLSX download and reopen in isolated Chromium. Uses only fictional data."""
from io import BytesIO
import os, sys
from openpyxl import load_workbook, Workbook
from playwright.sync_api import sync_playwright, expect

CURRENT=sys.argv[1]
BASE=sys.argv[2] if len(sys.argv)>2 else None
def file(sheet,rows,code=None,fmt=None):
    w=Workbook();s=w.active;s.title=sheet
    for row in rows:s.append(row)
    if code:s[code].number_format=fmt
    f=BytesIO();w.save(f)
    return dict(name=sheet+'.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=f.getvalue())
def download(p,button):
    with p.expect_download() as d:p.locator(button).click()
    return load_workbook(BytesIO(d.value.path().read_bytes()))
def cash(p,url):
    p.goto(url+'/cash-forecast.html')
    inputs=['id','ngay','loai','so_tien','ngay_kich_ban']
    def run(raw,fmt):
        f=file('DuKien',[inputs,['0001','2026-12-07','THU',raw,None]],'D2',fmt)
        p.locator('#cash-files').set_input_files(f)
        p.locator('#cash-start').fill('2026-12-07')
        p.locator('#cash-opening').fill('1000')
        p.locator('#cash-confirm').check()
        p.locator('#cash-run').click()
        expect(p.locator('#cash-status')).not_to_have_text('Chưa tính.')
    legacy=url==BASE
    for raw,fmt in ((1,'0%'),(600,'[$USD-409]#,##0'),(600,'#,##0" EUR"')):
        run(raw,fmt)
        if legacy:
            assert download(p,'#cash-save')['DuBao13Tuan']['G2'].value==1000+raw
        else:
            expect(p.locator('#cash-status')).to_contain_text('Ô D2')
            expect(p.locator('#cash-status')).to_contain_text('phần trăm hoặc ngoại tệ')
            expect(p.locator('#cash-save')).to_be_disabled()
    for raw,fmt in ((1,'General'),(600,'[$VND-42A]#,##0'),(600,'#,##0" ₫"')):
        run(raw,fmt)
        w=download(p,'#cash-save')
        assert w['DuBao13Tuan']['G2'].value==1000+raw and w['DuBao13Tuan']['G2'].data_type=='n'
        assert w['Nguon']['B2'].value=='0001' and w['Nguon']['B2'].data_type=='s'
    print('Legacy false cash VND verified.' if legacy else 'Cash 3 wrong units blocked at D2; 3 valid VND cases export correct numeric cash and text ID.')
def aging(p,url):
    p.goto(url+'/aging.html')
    p.locator('#aging-date').fill('2026-03-31')
    p.locator('#aging-invoices').set_input_files(file('Cong no',[
        ['id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu'],
        ['0004','0001','2026-03-01','2026-03-15',45000]]))
    p.locator('#aging-payments').set_input_files(file('Khoan thu',[
        ['id_khoan_thu','id_cong_no','ngay_thu','so_da_thu']]))
    p.locator('#aging-confirm').check()
    p.locator('#aging-run').click()
    expect(p.locator('#aging-export')).to_be_enabled()
    w=download(p,'#aging-export')
    assert w['Tuoi no']['C2'].value=='0004' and w['Tuoi no']['I2'].value==45000
    for sheet,note,end in [('Vet khoan thu','Không có dòng khoản thu để đối chiếu.','H'),('No ngoai ngay chot','Không có khoản phải thu ngoài ngày chốt.','F')]:
        sh=w[sheet]
        if url==BASE:
            assert sh.max_row==1
        else:
            assert sh['A2'].value==note and f'A2:{end}2' in sh.merged_cells
            assert sh['A2'].border.bottom.style=='thin' and sh.auto_filter.ref is None
    print('Legacy Aging tabs only had headings.' if url==BASE else 'Aging empty traces now have bordered explanatory rows; payable still 45000, ID 0004.')

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    p=b.new_page(accept_downloads=True,viewport={'width':390,'height':844})
    p.route('**/*',lambda r:r.continue_() if any(r.request.url.startswith(u+'/') for u in [CURRENT,BASE] if u) and r.request.method=='GET' else r.abort())
    if BASE: cash(p,BASE);aging(p,BASE)
    cash(p,CURRENT);aging(p,CURRENT)
    b.close()
