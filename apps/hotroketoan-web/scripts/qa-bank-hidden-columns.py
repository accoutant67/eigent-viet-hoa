import io
import sys
import threading
from tempfile import TemporaryDirectory
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parent
base=Path(sys.argv[1]).resolve()
chrome=Path(sys.argv[2]).resolve()
old='--before' in sys.argv
tmp=TemporaryDirectory(prefix='skill-bank-qa-'); fixtures=Path(tmp.name)

def xlsx(name, header, items, *, hide=None, offset=0):
    w=Workbook(); s=w.active; s.title='Nguon'
    if offset: s.append(['Sao kê thử'])
    s.append(header)
    for item in items:s.append(item)
    if hide:s.column_dimensions[hide].hidden=True
    p=fixtures/(name+'.xlsx'); w.save(p)
    original=load_workbook(p).active
    assert (original.column_dimensions[hide].hidden if hide else True)
    return p

h=['id','tham_chieu','so_tien']
inv=xlsx('invoice', h,[['HOA07','CK007',270000]])
rcpt=xlsx('bank-visible',h,[['0007','CK007',270000]],offset=1)
bank_hidden=xlsx('bank-hidden-money',h,[['0007','CK007',270000]],hide='C',offset=1)
inv_hidden=xlsx('invoice-hidden-ref',['so_tien','id','tham_chieu'], [[270000,'HOA07','CK007']],hide='C')
bal_vis=xlsx('balance-visible',['id','loai','so_tien'],[['0007','VAO',270000]])
bal_hide=xlsx('balance-hidden-kind',['id','loai','so_tien'],[['0007','VAO',270000]],hide='B')

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        name=path.split('?')[0].lstrip('/')
        return super().translate_path(path)
    def log_message(self,*args): pass

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=base))
threading.Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
        p.goto(f'http://127.0.0.1:{srv.server_port}/bank.html')
        f=lambda a:p.locator('#bank-'+a)
        for src,other,cell in ((rcpt,inv,None),(bank_hidden,inv,'C2'),(rcpt,inv_hidden,'C1')):
            f('source').set_input_files(src)
            f('invoices').set_input_files(other)
            f('confirm').check()
            f('run').click()
            if not old and cell:
                expect(f('status')).to_contain_text('ô Excel '+cell)
                expect(f('status')).to_contain_text('đang ẩn')
                expect(f('export')).to_be_disabled()
                print(src.name,other.name,'BLOCK',f('status').inner_text())
            else:
                expect(f('export')).to_be_enabled()
                with p.expect_download() as d:f('export').click()
                out=load_workbook(io.BytesIO(Path(d.value.path()).read_bytes()),data_only=True)
                s=out['Doi chieu']
                assert s['B2'].value=='Khớp 1–1' and s['B3'].value=='Khớp 1–1'
                assert s['F2'].value=='0007' and s['F2'].data_type=='s'
                assert s['G2'].value==270000 and s['G2'].data_type=='n'
                assert (s['E2'].value,s['E3'].value)==(3,2)
                assert s['G2'].border.bottom.style is not None
                print(src.name,other.name,'EXPORTED',s['B2'].value,s['G2'].value)
        for fixture,cell in ((bal_vis,None),(bal_hide,'B1')):
            f('balance-file').set_input_files(fixture)
            f('balance-start').fill('1000000')
            f('balance-end').fill('1270000')
            f('balance-confirm').check()
            f('balance-run').click()
            if not old and cell:
                expect(f('balance-status')).to_contain_text('ô Excel '+cell)
                expect(f('balance-status')).to_contain_text('cột loai đang ẩn')
                assert not f('balance-result').inner_text().strip()
                print(fixture.name,'BLOCK',f('balance-status').inner_text())
            else:
                expect(f('balance-status')).to_contain_text('Khớp số học')
                expect(f('balance-result')).to_contain_text('1.270.000')
                print(fixture.name,'ARITHMETIC MATCH',f('balance-status').inner_text())
        b.close()
finally:
    srv.shutdown()
    tmp.cleanup()
