"""Run against archived old public assets and optionally a candidate overlay.

CHROMIUM_PATH=/path/to/chromium python scripts/qa-payroll-invisible-id.py OLD_PUBLIC NEW_PUBLIC
Fixtures are generated in memory and no real payroll is needed.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
import xml.etree.ElementTree as ET
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

import os, sys
NS={'x':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass

def put(buf,rows,fmt=None):
    b=load_workbook(BytesIO(buf));s=b.active
    for i,row in enumerate(rows,2):
        for j,v in enumerate(row,1):s.cell(i,j).value=v
    if fmt:s[fmt[0]].number_format=fmt[1]
    f=BytesIO();b.save(f);return f.getvalue()

def main():
    base=Path(sys.argv[1])
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
        url=f'http://127.0.0.1:{server.server_port}/payroll.html'
        def dl(selector):
            with p.expect_download() as d:p.locator(selector).click()
            return d.value.path().read_bytes()
        p.goto(url)
        blank=dl('#payroll-sample')
        row=('0007','2026-11',10000,900,950,125,555,9270)
        typed=lambda f:put(blank,[row],f)
        def run(buf,status,passed=False):
            p.fill('#payroll-period','2026-11')
            p.locator('#payroll-file').set_input_files({'name':'synthetic.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf})
            expect(p.locator('#payroll-save')).to_be_disabled()
            p.locator('#payroll-confirm').check()
            p.locator('#payroll-run').click()
            expect(p.locator('#payroll-status')).to_contain_text(status)
            if not passed:
                expect(p.locator('#payroll-save')).to_be_disabled()
                return
            z=load_workbook(BytesIO(dl('#payroll-save')))
            s=z['DoiChieu'];data=list(s.values)
            assert data[1][1]=='0007' and data[1][3]=='Khớp' and data[1][12]==9270
            assert s['B2'].data_type=='s' and s['M2'].data_type=='n'
            assert all(q['A1'].border.bottom.style=='thin' for q in z)
            return data
        def hidden(c):return ('0007'+c,*row[1:])
        old=run(put(blank,[row,hidden('\u200b')]),'2 khớp',True)
        total=lambda data:next(x[12] for x in data[1:] if x[3]=='Tổng')
        assert total(old)==2*9270 and old[2][1]=='0007\u200b'
        print('BASE claims 2 matched employees, reports 18540 VND when one same-looking 0007 code differs only by U+200B.')
        if len(sys.argv)==2:return
        for name in ('payroll.html','payroll-ui.js'):
            p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=Path(sys.argv[2])/n))
        p.goto(url)
        for code in ('\u200b','\u2060','\u202e','\uFEFF'):
            run(put(blank,[row,hidden(code)]),'A3 có ký tự điều khiển hoặc không nhìn thấy')
        only=run(put(blank,[row]),'1 khớp',True)
        assert total(only)==9270
        for code in ('7','NV-THƯ'):
            clean=run(put(blank,[row,(code,*row[1:])]),'2 khớp',True)
            assert clean[2][1]==code and total(clean)==18540
        run(typed(('C2','"USD "0')),'Ô C2')
        print('Candidate holds exact invisible-ID A3; correct single VND 9270 and valid distinct IDs keep amounts, text typing and all bordered tabs.')
        browser.close()
    server.shutdown()
if __name__=='__main__':main()
