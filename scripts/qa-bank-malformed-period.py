"""Independent XLSX reopen and real Chromium bank reconciliation recovery."""
import argparse
import io
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def source(title, label, identifier, amount):
    wb=Workbook()
    sheet=wb.active
    sheet.title=title
    sheet.append([label])
    sheet.append(['id','tham_chieu','so_tien'])
    sheet.append([identifier,'CK-0007',amount])
    sink=io.BytesIO()
    wb.save(sink)
    raw=sink.getvalue()
    assert list(load_workbook(io.BytesIO(raw)).active.values)==[(label,None,None),('id','tham_chieu','so_tien'),(identifier,'CK-0007',amount)]
    return {'name':title+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':raw}

def check(page,base,red):
    page.goto(base+'/bank.html')
    el=lambda key:page.locator('#bank-'+key)
    el('invoices').set_input_files(source('Phải thu','Kỳ: 2026-10','HD007',270000))
    def bank(label,amount=270000):
        el('source').set_input_files(source('Sao kê',label,'0007',amount))
        expect(el('export')).to_be_disabled()
        expect(el('confirm')).not_to_be_checked()
        el('confirm').check()
        el('run').click()
    def reopen(status,amt):
        expect(el('export')).to_be_enabled()
        with page.expect_download() as handle:
            el('export').click()
        book=load_workbook(io.BytesIO(handle.value.path().read_bytes()))
        sheet=book['Doi chieu']
        assert sheet.freeze_panes=='A2' and sheet.auto_filter.ref=='A1:G3' and sheet['A1'].fill.patternType=='solid'
        assert sheet['F2'].data_type=='s' and sheet['G2'].data_type=='n'
        assert [(r[1],r[2],r[4],r[5],r[6]) for r in list(sheet.values)[1:]]==[
            (status,'CK-0007',3,'0007',amt),(status,'CK-0007',3,'HD007',270000)]
        trace=book['Truy vet']
        assert trace['F2'].value==trace['F3'].value=='B3' and trace['A1'].fill.patternType=='solid'
    for label in ('Kỳ: 2026-13','Kỳ: 2026-Q5','Kỳ: 2026-9'):
        bank(label)
        if red:
            reopen('Khớp 1–1',270000)
            continue
        expect(el('status')).to_contain_text('dòng Excel 1')
        expect(el('status')).to_contain_text(label.split(': ')[1])
        expect(el('export')).to_be_disabled()
    if red:
        print('RED: 3 invalid structured periods exported false exact matches, reopened in Excel.')
        return
    bank('Kỳ: 2026-09')
    expect(el('result')).to_contain_text('Không đối soát hai phạm vi đã ghi khác nhau')
    expect(el('export')).to_be_disabled()
    bank('Kỳ: 2026-10')
    reopen('Khớp 1–1',270000)
    bank('Kỳ: 2026-10',269999)
    reopen('Chuyển thiếu, cần rà',269999)
    bank('Kỳ tháng 10/2026')
    reopen('Khớp 1–1',270000)
    print('GREEN: 3 malformed periods blocked, valid mismatch blocked, corrected exact + partial + handwritten XLSX reopened.')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('dist',type=Path)
    parser.add_argument('chromium',type=Path)
    parser.add_argument('--red',action='store_true')
    args=parser.parse_args()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=args.dist.resolve()))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as browser:
            chrom=browser.chromium.launch(executable_path=str(args.chromium.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
            check(chrom.new_page(viewport={'width':390,'height':844},accept_downloads=True),f'http://127.0.0.1:{server.server_port}',args.red)
    finally:
        server.shutdown()
