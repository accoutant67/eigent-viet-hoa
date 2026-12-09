"""Synthetic local Chromium test: raw Excel is not always displayed VND."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from sys import argv
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

root,chrome=(Path(v).resolve() for v in argv[1:3])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=b.new_page(viewport={'width':390,'height':820},accept_downloads=True)
        p.goto(f'http://127.0.0.1:{server.server_port}/payroll.html')
        f=lambda x:p.locator('#payroll-'+x)
        with p.expect_download() as got:f('sample').click()
        template=Path(got.value.path()).read_bytes()
        assert load_workbook(BytesIO(template)).active['C2'].value is None
        def case(value,nf):
            bk=load_workbook(BytesIO(template)); s=bk.active
            for col,v in enumerate(('0007','2026-12',value,0,0,0,0,value),1):s.cell(2,col).value=v
            s['C2'].number_format=nf
            buf=BytesIO();bk.save(buf)
            f('period').fill('2026-12')
            f('file').set_input_files({'name':'payroll-qa.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf.getvalue()})
            f('confirm').check()
            f('run').click()
        def matched(n):
            expect(f('status')).to_contain_text('1 khớp')
            with p.expect_download() as t:f('save').click()
            out=load_workbook(BytesIO(Path(t.value.path()).read_bytes()),data_only=True)['DoiChieu']
            assert out['B2'].value=='0007' and out['B2'].data_type=='s'
            assert out['M2'].value==n and out['M2'].data_type=='n'
            assert out['M2'].border.bottom.style=='thin' and out.freeze_panes=='A2'
        for value,nf,shown,label in [(12000,';;;','','đang bị định dạng che'),(12000,'[>1000]\"\";0','','đang bị định dạng che'),(12000,'\" \"',' ','đang bị định dạng che')]:
            assert p.evaluate('([fmt,n])=>XLSX.SSF.format(fmt,n)',[nf,value])==shown
            case(value,nf)
            if '--baseline' in argv:
                matched(value); print(f'RED shows {shown}, falsely matches raw {value}.')
            else:
                expect(f('status')).to_contain_text('Ô C2')
                expect(f('status')).to_contain_text(label)
                expect(f('save')).to_be_disabled()
                print(f'GREEN shows {shown}, exact C2 held.')
        for nf in ('#,##0','#,##0" VND"','#,##0","'):
            case(12000,nf); matched(12000)
        case(1000,'[>1000]"";0'); matched(1000)
        case(0,'#,##0;-#,##0;"-"'); matched(0)
        print('Controls preserve ordinary VND, visible conditional amounts and ordinary zero-as-dash display.')
        b.close()
finally:
    server.shutdown()
