"""Check local VAT and HTKK catalog assets and availability boundaries in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from sys import argv
from threading import Thread
from playwright.sync_api import sync_playwright,expect
stage,chrome=map(Path,argv[1:3]); old='--before' in argv
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--single-process','--no-sandbox','--disable-gpu'])
        pg=b.new_page(viewport={'width':390,'height':844})
        pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
        errors=[]; bad=[]
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('response',lambda r:bad.append(r.url) if r.status>=400 else None)
        pg.goto(origin+'/mau-htkk.html')
        q=pg.locator('#cat-query')
        if old:
            assert any('htkk-export-gate.js' in x for x in bad) and any('HTKKExportGate' in x for x in errors),(bad,errors)
            pg.goto(origin+'/vat.html')
            assert pg.locator('#vat-example').count()==1 and pg.locator('#vat-842-demo').count()==1
            assert any('vat-groups-ui.js' in x for x in bad),bad
            print('RED: missing runtime assets, catalog render exception, unsupported demo controls on VAT')
        else:
            expect(pg.locator('#cat-status')).to_contain_text('260/260')
            for code,version in [('842','2.8.3'),('2032','3.0.9')]:
                q.fill(code); expect(pg.locator('#cat-status')).to_contain_text('1/260')
                pg.locator('#cat-results summary').click()
                expect(pg.locator('#cat-results')).to_contain_text('Mã HTKK '+code+' · XML '+version)
                expect(pg.locator('#cat-results details')).to_contain_text('không xuất Excel hoặc XML để nộp')
            q.fill('99999'); expect(pg.locator('#cat-status')).to_contain_text('0/260')
            pg.goto(origin+'/vat.html')
            for key in ('#vat-example','#vat-group-section','#vat-842-demo'):assert pg.locator(key).count()==0,key
            pg.locator('#vat-run').click(); expect(pg.locator('#vat-status')).to_contain_text('Chọn cả hai bảng')
            for key in ('#vat-approve','#vat-export','#vat-export-xlsx','#vat-export-template'):expect(pg.locator(key)).to_be_disabled()
            assert pg.locator('a[href="/lap-to-khai.html"]').count()==1 and pg.locator('a[href="/vat-q1-2025-reduction.html"]').count()==1
            assert not bad and not errors,(bad,errors)
            print('GREEN: 260 indexed; exact codes 842/2032; no assets/page errors; no demo; missing inputs locked')
        b.close()
finally:
    srv.shutdown()
