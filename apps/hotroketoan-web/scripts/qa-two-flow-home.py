"""Browser smoke of the two tasks and protected entry links, using an isolated host."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import expect, sync_playwright
import re

p=ArgumentParser()
p.add_argument('root',type=Path)
p.add_argument('chromium',type=Path)
a=p.parse_args()
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=a.root.resolve()))
Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_port}'
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=str(a.chromium.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=browser.new_page()
        failures=[]; post=[]
        page.on('pageerror',lambda e:failures.append(str(e)))
        page.on('request',lambda r:post.append(r.url) if r.method=='POST' else None)
        for width in (360,390,1366):
            page.set_viewport_size({'width':width,'height':900})
            page.goto(base+'/')
            expect(page.get_by_role('heading',name='Hai luồng làm việc')).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
            for title,route in [('Mở luồng lập tờ khai','/lap-to-khai.html'),('Mở luồng kiểm BCTC','/kiem-bctc.html')]:
                with page.expect_navigation() as nav:
                    page.get_by_role('link',name=title).click()
                assert nav.value.ok
                assert page.url==base+route
                assert page.locator('main h1').count()==1
                assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
                page.go_back()
            expect(page.get_by_role('link',name=re.compile('Đăng ký MST')).first).to_have_attribute('href','#mst')
            expect(page.get_by_role('link',name=re.compile('Hồ sơ BHXH')).first).to_have_attribute('href','/bhxh.html')
            expect(page.get_by_role('link',name=re.compile('Soạn văn bản')).first).to_have_attribute('href','/document.html')
            assert not failures and not post,(failures,post)
            print(width,'— two working routes, no horizontal overflow or outbound POST; accepted links retained')
        browser.close()
finally:
    s.shutdown();s.server_close()
