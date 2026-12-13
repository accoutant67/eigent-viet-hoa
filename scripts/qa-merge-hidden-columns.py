"""Private Chromium/source reopen/output reopen: detect populated hidden Excel columns."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

base,chrome=(str(Path(arg).resolve()) for arg in argv[1:3])
baseline='--baseline' in argv[3:]
marker='SYNTHETIC-NOT-FOR-EXPORT-0007'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass

def source(name,key,value,hidden=''):
    w=Workbook();s=w.active;s.title='Doanh thu'
    s.append(['ma','don_vi','so_tien','ghi_chu']);s.append([key,'Bắc',value,marker if key=='0007' else 'đã kiểm'])
    if hidden=='group':s.column_dimensions.group('C','G',hidden=True)
    if hidden in ('D','H'):s.column_dimensions[hidden].hidden=True
    bio=BytesIO();w.save(bio);raw=bio.getvalue()
    sheet=load_workbook(BytesIO(raw)).active
    assert (sheet['A2'].value,sheet['C2'].value)==(key,value)
    if hidden=='group':
        dim=sheet.column_dimensions['C'];assert dim.hidden and (dim.min,dim.max)==(3,7)
    elif hidden: assert sheet.column_dimensions[hidden].hidden
    return {'name':name,'mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':raw}

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=['--no-sandbox','--single-process','--disable-gpu'])
        page=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
        page.goto(f'http://127.0.0.1:{srv.server_port}/merge.html')
        el=lambda name:page.locator('#mg-'+name)
        def run(hidden,amount='so_tien',sibling=True,blocked=None):
            files=[source('thu.xlsx','0007',700000,hidden)]
            if sibling:files.append(source('da-ra.xlsx','0008',40000))
            el('files').set_input_files(files)
            el('amount').fill(amount);el('group').fill('');el('unique').fill('ma')
            el('run').click()
            if blocked:
                expect(el('status')).to_contain_text(blocked);expect(el('save')).to_be_disabled()
                return
            expect(el('status')).to_contain_text('Đã đối chiếu')
            with page.expect_download() as d:el('save').click()
            return load_workbook(BytesIO(d.value.path().read_bytes())),d.value.suggested_filename
        def total(book):return next(r[2] for r in book['DoiChieu'].values if r[0]=='Tổng')
        def values(book):return {str(c.value) for sh in book for row in sh for c in row}
        for kind,cell in [('D','D1'),('group','C1')]:
            doc,name=run(kind)
            if baseline:
                assert total(doc)=='740000' and 'CHUA_DU' not in name and marker in values(doc)
            else:
                assert total(doc)=='40000' and 'CHUA_DU' in name and marker not in values(doc)
                assert doc['DuLieu']['D2'].value=='0008' and doc['DuLieu']['D2'].border.bottom.style=='thin'
                assert doc['DuLieu'].freeze_panes=='A2'
                assert 'Doanh thu!'+cell in doc['NgoaiLe']['D2'].value
                expect(el('results')).to_contain_text('Tổng tạm tính')
        if baseline:
            assert marker in values(run('D',amount='')[0])
            print('RED: both hidden workbooks export complete 740,000 and expose hidden note, including when no amount requested.')
        else:
            assert marker not in values(run('D',amount='')[0])
            assert total(run('')[0])==total(run('H')[0])=='740000'
            run('D',sibling=False,blocked='Doanh thu!D1')
            print('GREEN: grouped amount or hidden note withholds whole file, exact location; clean sibling provisional 40,000 in framed Excel, blank/visible controls 740,000.')
        browser.close()
finally:
    srv.shutdown()
