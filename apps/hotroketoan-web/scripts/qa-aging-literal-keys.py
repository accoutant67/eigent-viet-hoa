"""Chromium/OOXML A/B using only synthetic receivables and payment workbooks."""
import io
import os
from pathlib import Path
import sys
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

DEBTS=('id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu')
PAID=('id_khoan_thu','id_cong_no','ngay_thu','so_da_thu')
origin=sys.argv[1].rstrip('/')
baseline='--baseline' in sys.argv[2:]

def book(name, rows, format_cell=None):
    w=Workbook()
    for row in rows:w.active.append(row)
    if format_cell:w.active[format_cell].number_format='00000'
    buf=io.BytesIO();w.save(buf)
    return {'name':name+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'buffer':buf.getvalue()}

def debt(code,customer='00001'):
    return code,customer,'2026-01-01','2026-01-31',1000

def pay(code,ref):
    return code,ref,'2026-01-10',100

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
                             args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    errors, external=[],[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda req:external.append(req.url) if not req.url.startswith(origin+'/') else None)
    page.goto(origin+'/aging.html')
    elem=lambda key:page.locator('#aging-'+key)
    elem('date').fill('2026-02-01')
    def run(d,p):
        elem('invoices').set_input_files(d)
        elem('payments').set_input_files(p)
        expect(elem('export')).to_be_disabled()
        elem('confirm').check()
        elem('run').click()
    def download():
        with page.expect_download() as d:
            elem('export').click()
        return load_workbook(io.BytesIO(Path(d.value.path()).read_bytes()),data_only=True)
    numeric=book('cong-no',[DEBTS,debt(123)],'A2')
    literal=book('cong-no',[DEBTS,[],debt('00123')])
    if baseline:
        run(numeric,book('khoan-thu',[PAID,pay('00007','123')]))
        expect(elem('result')).to_contain_text('Còn phải thu: 900 VND')
        a=download()['Tuoi no']
        assert a['C2'].value=='123' and a['I2'].value==900
        print('A: 00123 padded in Excel silently matched to different literal 123.')
    else:
        # Ordinary .xlsx uses inline strings via openpyxl; numeric amounts are allowed.
        run(literal,book('khoan-thu',[PAID,[],pay('00007','00123')]))
        expect(elem('result')).to_contain_text('Còn phải thu: 900 VND')
        w=download();a=w['Tuoi no']; trace=w['Vet khoan thu']
        assert [a[f'{col}2'].value for col in 'BCD GHIJK'.replace(' ','')]==[3,'00123','00001',1000,100,900,1,'qua_han_1_30']
        assert [trace[f'{col}2'].value for col in 'ABCDH']==[3,'00007','00123','00123',100]
        assert all(a[f'{col}2'].data_type=='s' for col in 'CD')
        assert all(trace[f'{col}2'].data_type=='s' for col in 'BCD')
        for source, payment, error in [
            (numeric,book('thu',[PAID,pay('00007','123')]),'Công nợ: id_cong_no tại ô A2'),
            (numeric,book('thu',[PAID,pay('00007','00123')]),'Công nợ: id_cong_no tại ô A2'),
            (book('no',[DEBTS,debt('00123',1)],'B2'),book('thu',[PAID,pay('00007','00123')]),'Công nợ: ma_khach tại ô B2'),
            (literal,book('thu',[PAID,pay(7,'00123')],'A2'),'Khoản thu: id_khoan_thu tại ô A2'),
            (literal,book('thu',[(PAID[3],PAID[2],PAID[0],PAID[1]),[],(100,'2026-01-10','00007',123)],'D3'),
             'Khoản thu: id_cong_no tại ô D3'),
        ]:
            run(source,payment);expect(elem('status')).to_contain_text(error)
            expect(elem('export')).to_be_disabled()
            expect(elem('result')).not_to_contain_text('900 VND')
        run(literal,book('thu',[PAID,pay('00007','123')]))
        expect(elem('result')).to_contain_text('không có mã công nợ tương ứng')
        expect(elem('export')).to_be_disabled()
        # Generate workbook with sharedStrings within the test browser; avoid extra package.
        shared=page.evaluate("""headers=>{
          const b=XLSX.utils.book_new(),s=XLSX.utils.aoa_to_sheet([headers,['00007','00123','2026-01-10',100]]);
          XLSX.utils.book_append_sheet(b,s,'Shared strings');
          return Array.from(new Uint8Array(XLSX.write(b,{type:'array',bookType:'xlsx',bookSST:true})));
        }""",list(PAID))
        run(literal,{'name':'thu-shared.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                     'buffer':bytes(shared)})
        expect(elem('result')).to_contain_text('Còn phải thu: 900 VND')
        verify=download()
        assert verify['Vet khoan thu']['D2'].value=='00123'
        print('B: all four identifier columns type-checked, physical D3 after reordered headers, valid inline/shared texts retain 00123 and balance 900.')
    assert not errors and not external,(errors,external)
    browser.close()
