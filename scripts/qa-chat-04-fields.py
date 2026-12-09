from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import argparse, os

args=argparse.ArgumentParser()
args.add_argument('dist',type=Path)
args.add_argument('override',type=Path,nargs='?')
args.add_argument('--baseline',action='store_true',help='Assert the original regression reproduces.')
opts=args.parse_args()
base,override=opts.dist,opts.override
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=base))
Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    p=b.new_page(viewport={'width':390,'height':850})
    posts=[]
    p.route('**/api/skill-help',lambda rt: (posts.append(rt.request.method),rt.fulfill(json={'available':False})))
    if override:
        for name in ('help-chat-dialogue-core.js',):
            p.route('**/'+name+'*',lambda rt, _req, n=name:rt.fulfill(path=override/n))
    p.goto(f'http://127.0.0.1:{srv.server_port}/')
    p.locator('.sk-chat-launch').click()
    def ask(q):
        box=p.locator('.sk-chat-input')
        answers=p.locator('.sk-chat-message.answer')
        old_count=answers.count()
        box.fill(q)
        box.press('Enter')
        expect(answers.nth(old_count)).to_be_visible()
        return answers.last
    r=ask('Mẫu 04/SS-HĐĐT')
    if opts.baseline:
        expect(r).not_to_contain_text('từ hóa đơn gốc')
        print('RED: exact standalone 04 title lacks form-field navigation.')
    else:
        expect(r).to_contain_text('từ hóa đơn gốc')
        expect(r.locator('a')).to_have_attribute('href','/document')
        expect(ask('Cần nhập những gì?')).to_contain_text('thông tin sai và thông tin đúng')
        expect(ask('Không có mã cơ quan thuế thì sao?')).to_contain_text('để trống ô mã cơ quan thuế cấp')
        expect(ask('Vậy nộp được chưa?')).to_contain_text('không thay tệp nộp điện tử')
        expect(ask('Cần nhập gì cho hồ sơ BHXH 600?').locator('a')).to_have_attribute('href','/bhxh')
        expect(ask('Cần nhập những gì?')).not_to_contain_text('từ hóa đơn gốc')
        assert 'POST' not in posts
        print('GREEN: exact title, short field/source follow-ups, unencoded case, no filing claim, topic isolation and no POST.')
    b.close()
srv.shutdown()
