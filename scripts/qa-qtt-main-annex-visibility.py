"""Use archived blank TT80-2.9.3 and fully invented annexes only; readback against independent rows."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from threading import Thread
from sys import argv

import openpyxl
from playwright.sync_api import expect, sync_playwright

base, candidate, blank, chromium, fixture=(Path(a).resolve() for a in argv[1:6])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
try:
    with TemporaryDirectory() as tmp,sync_playwright() as pw:
        path=Path(tmp)
        run(['node',str(fixture),str(base/'mst-vendor/xlsx.full.min.js'),str(blank),str(path)],check=True)
        originals=['one.xlsx','two.xlsx']
        tabs=[list(openpyxl.load_workbook(path/n).active.values)[1:] for n in originals]
        o,t=tabs
        resident=[row for row in t if row[1]=='Cư trú']
        not_resident=[row for row in t if row[1]=='Không cư trú']
        rin=sum(row[3] for row in o)+sum(row[4] for row in resident)
        nin=sum(row[4] for row in not_resident)
        rwh=sum(row[6] for row in o)+sum(row[5] for row in resident)
        nwh=sum(row[5] for row in not_resident)
        expected=(rin+nin,rin,nin,rwh+nwh,rwh,nwh)
        assert expected==(140000000,100000000,40000000,5200000,3300000,1900000)
        assert o[0][1]=='0000000001' and t[0][3]=='000000000022'
        main=openpyxl.load_workbook(path/'valid.xlsx',data_only=True)['05']
        assert tuple(main[f'U{i}'].value for i in (60,61,62,73,74,75))==expected
        def row(w): w.active.row_dimensions[2].hidden=True
        def col(w): w.active.column_dimensions['D'].hidden=True
        def group(w): w.active.column_dimensions.group('E','F',hidden=True)
        def blank(w): w.active.row_dimensions[8].hidden=True
        def header(w): w.active.row_dimensions[1].hidden=True
        cases=[(0,row,'Nguon!A2'),(0,col,'Nguon!D1'),(1,group,'Nguon!E1'),(1,header,'Nguon!A1')]
        for index,(i,mutate,_) in enumerate(cases):
            w=openpyxl.load_workbook(path/originals[i]);mutate(w);w.save(path/f'bad{index}.xlsx')
        w=openpyxl.load_workbook(path/originals[1]);blank(w);w.save(path/'blank-hidden.xlsx')
        b=pw.chromium.launch(executable_path=str(chromium),args=['--single-process','--no-sandbox','--disable-gpu'])
        p=b.new_page(viewport={'width':390,'height':840})
        requests=[];errors=[]
        p.on('request',lambda r:requests.append(r.url) if not r.url.startswith(url+'/') else None)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url+'/tncn.html')
        f=lambda k:p.locator('#qtt-main-'+k)
        def init(): p.locator('#qtt-main-panel > summary').click()
        def check(files,name,expected_text,rows):
            for k,src in zip(('form','one','two'),[name,*files]):
                f(k).set_input_files(path/src)
            f('scope').check();f('run').click()
            expect(f('status')).to_contain_text(expected_text)
            expect(f('rows').locator('dd')).to_have_count(rows)
            if rows:
                for row,n in zip(f('rows').locator('dd').all(),expected):
                    expect(row).to_contain_text('Đối chứng '+f'{n:,}'.replace(',','.'))
        init()
        for index,(i,_,_) in enumerate(cases):
            files=originals.copy();files[i]=f'bad{index}.xlsx'
            check(files,'valid.xls','Khớp 6/6',6)
            print('RED baseline false match:',cases[index][2],flush=True)
        p.route('**/qtt-main-review.js*',lambda r:r.fulfill(path=candidate))
        p.goto(url+'/tncn.html');init()
        for index,(i,_,addr) in enumerate(cases):
            files=originals.copy();files[i]=f'bad{index}.xlsx'
            check(files,'valid.xls',addr,0)
            expect(f('status')).to_contain_text('đang ẩn')
            print('GREEN candidate holds:',addr,flush=True)
        check(originals,'valid.xls','Khớp 6/6',6)
        check(originals,'valid.xlsx','Khớp 6/6',6)
        check([originals[0],'blank-hidden.xlsx'],'valid.xls','Khớp 6/6',6)
        check(originals,'minus-one.xls','Có 1 chỉ tiêu lệch',6)
        assert not requests and not errors,(requests,errors)
        print('Archived TT80 2.9.3: 4 false six-for-six baseline; 4 exact blocked by visibility. Clean BIFF8 and XLSX 6/6, hidden blank accepted, one VND mismatch kept; independent values and text IDs reread.')
        b.close()
finally:
    srv.shutdown()
