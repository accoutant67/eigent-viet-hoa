from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
import xml.etree.ElementTree as ET
import os,sys
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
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
    base=sys.argv[1]
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--single-process','--disable-gpu'])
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
            return data
        foreign=typed(('C2','"USD "0'))
        old=run(foreign,'1 khớp',True)
        print('BASE false Khớp + native export 9270 VND: base salary supplied as displayed USD.')
        for name in ('payroll.html','payroll-ui.js'):
            p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=Path(sys.argv[2])/n))
        p.goto(url)
        for cell,style in [('C2','"USD "0'),('D2','[$EUR-407]0'),('E2','"$"0'),
                           ('F2','"JPY "0'),('G2','"CHF "0'),('H2','"£"0')]:
            run(typed((cell,style)),f'Ô {cell}')
            expect(p.locator('#payroll-status')).to_contain_text('ngoại tệ')
        for cell,style in [('C2','General'),('C2','0 "₫"'),('D2','[$VND-42A]#,##0'),
                           ('E2','[$-42A]#,##0'),('H2','0 "VND"')]:
            assert run(typed((cell,style)),'1 khớp',True)==old
        print('CANDIDATE all six amount-column holds; five ordinary/VND styles reopen identical original row/totals.')
        browser.close()
    server.shutdown()
if __name__=='__main__':main()
