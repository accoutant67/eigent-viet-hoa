"""Exercise the actual existing draft with a pinned native-layout synthetic Q2 case."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from subprocess import run
from sys import argv
from tempfile import TemporaryDirectory
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect
dist, blank, chrome = map(Path, argv[1:4])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=dist.resolve())) as server, TemporaryDirectory() as tmp, sync_playwright() as p:
    Thread(target=server.serve_forever,daemon=True).start()
    d=Path(tmp)
    run(['node',str(Path(__file__).with_name('kk-2025-q2-fixture.cjs')),str(dist/'mst-vendor/xlsx.full.min.js'),str(blank),tmp],check=True)
    b=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    assert page.goto(f'http://127.0.0.1:{server.server_port}/kk-2025.html').status==200
    f=lambda n:page.locator('#kk-'+n)
    f('period').select_option('2025-Q2')
    def download(n):
        with page.expect_download() as x:
            f(n).click()
        return load_workbook(BytesIO(x.value.path().read_bytes()),data_only=True)
    w=download('template')
    t=w['Nguon']
    assert [c.value or None for c in t[2]]==['2025-Q2',None,None,'NO']+[None]*14, [c.value for c in t[2]]
    assert t['R2'].border.bottom.style=='thin' and t.freeze_panes=='A2'
    w.close()
    def compare(form,state,good=False):
        f('form').set_input_files(d/form)
        f('source').set_input_files(d/'source.xlsx')
        f('confirm').check()
        f('run').click()
        expect(f('status')).to_contain_text(state)
        if good:
            return download('export')
        expect(f('export')).to_be_disabled()
    for mode,state,delta in [('allocation-text-zero','Khớp',(0,0,0)),('ok','Khớp', (0,0,0)),('same-total','Không khớp',(0,100000,-100000))]:
        w=compare(mode+'.xlsx',state,True)
        t=w['Chi tieu']
        v={str(row[0]):row for row in list(t.values)[1:]}
        assert t['E2'].border.bottom.style=='thin' and t['C2'].data_type=='n'
        assert [v[k][2] for k in ('18','21','26','29')]==[4,680000000,290000000,25000000]
        assert tuple(v[k][4] for k in ('29','30','31'))==delta
        assert 'không phải tờ khai' in w['Pham vi']['B1'].value
        w.close()
    for filename,state in [('month.xlsx','Kỳ của khung'),('amended.xlsx','không nhận bổ sung'),('blank.xlsx','[30] thiếu số'),('wrong-frame.xlsx','Không khớp khung'),('bad-formula.xlsx','tại [29]'),('leak.xlsx','đặc thù khác 0'),('allocation.xlsx','01-1!L44'),('allocation-second.xlsx','01-1!M74'),('allocation-formula.xlsx','01-1!P46'),('allocation-structure.xlsx','01-1!M72')]:
        compare(filename,state)
    b.close()
    print('PASS no synthetic values in download; Excel framed; correct and compensating errors plus ten holds including both annex sections')
