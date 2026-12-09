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
    expect(ask('Soạn 04/SS-HĐĐT, tải Word được không?')).to_contain_text('Word chưa ký')
    r=ask('Lý do ngắn có soạn được không?')
    if opts.baseline:
        expect(r).to_contain_text('Với công văn thông thường')
        print('RED: 04 context leaked into ordinary short reason response.')
    else:
        expect(r).to_contain_text('không thay cho các ô thông tin hóa đơn')
        expect(r).not_to_contain_text('Dời lịch họp')
        expect(r.locator('a')).to_have_attribute('href','/document')
        expect(ask('Vậy nộp được chưa?')).to_contain_text('không thay tệp nộp điện tử')
        expect(ask('Đổi lịch họp, lý do Bận. Vẫn soạn được không?')).to_contain_text('Với công văn thông thường')
        expect(ask('04/SS-HĐĐT lý do ngắn có soạn được không?')).to_contain_text('không thay cho các ô thông tin hóa đơn')
        expect(ask('04/SS-HĐĐT phải nộp điện tử không?')).not_to_contain_text('lý do ngắn không thay')
        expect(ask('Hồ sơ BHXH 600 cần gì?').locator('a')).to_have_attribute('href','/bhxh')
        assert 'POST' not in posts
        print('GREEN: 04 short reason stays scoped; explicit switch, normal letters, filing and BHXH remain distinct.')
    b.close()
srv.shutdown()
