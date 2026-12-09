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
    r=ask('Đơn xin nghỉ việc kính gửi ai?')
    if opts.baseline:
        expect(r).not_to_contain_text('dùng tên đơn vị đang làm việc')
        print('RED: combined resignation/title recipient question has no template-specific guidance.')
    else:
        expect(r).to_contain_text('dùng tên đơn vị đang làm việc')
        expect(r.locator('a')).to_have_attribute('href','/document')
        expect(ask('Thế ngày lập đơn có phải là ngày nghỉ việc không?')).to_contain_text('ô này không tự lấy ngày lập')
        expect(ask('Vậy cần ghi lý do không?')).to_contain_text('Không bắt buộc ghi lý do')
        expect(ask('Đơn xin nghỉ việc phải báo trước bao lâu?')).to_contain_text('không tự tính hạn báo trước')
        expect(ask('Soạn thông báo đơn phương chấm dứt hợp đồng lao động')).not_to_contain_text('dùng tên đơn vị đang làm việc')
        expect(ask('Kính gửi ai?')).not_to_contain_text('dùng tên đơn vị đang làm việc')
        assert 'POST' not in posts
        print('GREEN: named or contextual resignation recipient/dates, no inferred notice, topic isolation, no POST.')
    b.close()
srv.shutdown()
