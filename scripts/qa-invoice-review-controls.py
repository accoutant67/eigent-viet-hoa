"""Check review branch preserves the deployed blank template and formatted buyer guard."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

base,chrome=(Path(x).resolve() for x in argv[1:3])
pdf='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
        p.goto(f'http://127.0.0.1:{server.server_port}/invoice.html')
        get=lambda s:p.locator('#inv-'+s)
        assert get('sample').count()==0
        with p.expect_download() as dl: get('template').click()
        assert dl.value.suggested_filename=='Mau-hoa-don-trong.xlsx'
        sample=load_workbook(BytesIO(dl.value.path().read_bytes()))
        s=sample['HoaDon']
        assert s.max_row==25 and s.freeze_panes=='A2'
        assert s['B25'].border.bottom.style=='thin' and all(x.value is None for row in s.iter_rows(min_row=2) for x in row)
        for row,src in enumerate([
            ('2026-07-14','0007','C26TAA','0000000001',500000,50000,550000,1234567890,'VND'),
            ('2026-07-14','0008','C26TAA','0000000001',600000,60000,660000,'1234567890','VND'),
            ('2026-07-14','0009','C26TAA','0000000001',100,10,110,'1234567890','VND')
        ],2):
            for col,value in enumerate(src,1): s.cell(row,col).value=value
        s['H2'].number_format='0"-001"'; s['E4'].number_format='"USD" 0'
        inp=BytesIO();sample.save(inp)
        get('period').fill('2026-07');get('buyer').fill('1234567890')
        get('file').set_input_files({'name':'input.xlsx','mimeType':pdf,'buffer':inp.getvalue()})
        get('run').click();expect(get('summary')).to_contain_text('3 mục · 2 mục cần rà')
        with p.expect_download() as report:get('report').click()
        out=load_workbook(BytesIO(report.value.path().read_bytes()))['SoatXet']
        assert out.freeze_panes=='A2' and out['M2'].border.bottom.style=='thin'
        heads={c.value:c.column for c in out[1]}
        read=lambda row,col:out.cell(row,heads[col]).value
        assert read(2,'mst_mua')=='1234567890' and read(2,'so')=='0007' and 'KIEU_O_MST_MUA' in read(2,'ma_co')
        assert read(3,'tong')=='660000' and read(3,'ket_qua')=='KHONG_PHAT_HIEN_SAI_LECH_CO_BAN'
        assert 'KIEU_O_TIEN' in read(4,'ma_co') and 'HoaDon!E4' in read(4,'ghi_chu')
        browser.close()
finally:
    server.shutdown()
print('Invoice review branch: blank bordered template reapplied; 660000 clear; branch display and USD are held.')
