"""Reproduce HTML user-input truncation and verify exact native Excel, no external traffic."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def lane(browser,stage,old):
    s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage))
    Thread(target=s.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{s.server_port}/'
    p=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    errors=[];outside=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url) else None)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    try:
        p.goto(url+'lap-to-khai.html')
        el=lambda key:p.locator('#guided-'+key)
        field=lambda code:p.locator(f'#guided-form input[name="{code}"]')
        def save():
            with p.expect_download() as d:el('export-review').click()
            path=Path(d.value.path());w=load_workbook(BytesIO(path.read_bytes()),read_only=True)
            cells={r[0]:(r[2],type(r[2])) for r in w['Chi tieu'].values};w.close();return cells
        def set_amount(raw):
            field('22').fill('');field('22').focus();p.keyboard.insert_text(raw)
        for period in ['2025-03','2025-Q1']:
            el('period').select_option(period)
            for c in ['22','23','24','23a','24a','25','26','29','30','31','base8','tax8','base10','tax10','32a']:field(c).fill('0')
            field('29').fill('100000000')
            field('scope').check()
            assert save()['[43]']==(0,int)
            for raw,cut in [('1000000000000001','100000000000000'),('1000000        2000000','1000000        ')]:
                set_amount(raw)
                if old:
                    expect(field('22')).to_have_value(cut)
                    r=save()
                    assert r['[22]']==r['[43]']==(int(cut),int)
                else:
                    expect(field('22')).to_have_value(raw)
                    expect(el('status')).to_contain_text('[22]')
                    expect(el('export')).to_be_disabled()
                    expect(el('export-review')).to_be_disabled()
            if not old:
                set_amount('999999999999999')
                assert save()['[43]']==(999999999999999,int)
                field('23').fill('100000000')
                field('24').fill('1');field('25').fill('1')
                expect(el('status')).to_contain_text('15 chữ số')
                expect(el('export-review')).to_be_disabled()
                field('22').fill('999999999999998')
                assert save()['[43]']==(999999999999999,int)
        assert not errors and not outside,(errors,outside)
        assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
        print(('OLD: ' if old else 'NEW: ')+'both periods verified through real Chromium input and native Excel.')
    finally:
        p.close();s.shutdown();s.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        lane(b,str(Path(argv[2]).resolve()),argv[3]=='before');b.close()
