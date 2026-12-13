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
        for name in ('help-chat-dialogue-core.js','help-chat-dialogue.js'):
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
    r=ask('Mình muốn soạn đơn xin nghỉ việc')
    if opts.baseline:
        expect(r).not_to_contain_text('ngày làm việc cuối cùng dự kiến')
        print('RED: source-first resignation guidance and its fields were absent.')
    else:
        expect(r.locator('a')).to_have_attribute('href','/document')
        expect(r).to_contain_text('ngày làm việc cuối cùng dự kiến')
        expect(r).to_contain_text('Công báo')
        expect(ask('Cần nhập gì?')).to_contain_text('địa danh')
        expect(ask('Thế có cần lý do không?')).to_contain_text('một câu ngắn')
        expect(ask('Phải báo trước bao lâu?')).to_contain_text('không tự tính hạn báo trước')
        expect(ask('Có xuất PDF được không?')).to_contain_text('In/Lưu PDF')
        expect(ask('Soạn thông báo đơn phương chấm dứt hợp đồng lao động')).not_to_contain_text('ngày làm việc cuối cùng dự kiến')
        expect(ask('Cần nhập gì?')).not_to_contain_text('ngày làm việc cuối cùng dự kiến')
        expect(ask('Đơn xin thôi việc')).to_contain_text('ngày làm việc cuối cùng dự kiến')
        ask('CCCD 012345678912')
        expect(ask('Cần nhập gì?')).not_to_contain_text('ngày làm việc cuối cùng dự kiến')
        expect(p.locator('.sk-chat-feed')).not_to_contain_text('012345678912')
        expect(ask('Công văn muốn dời lịch họp, lý do ngắn được không?')).not_to_contain_text('ngày làm việc cuối cùng dự kiến')
        assert 'POST' not in posts
        print('GREEN: resignation title/alias, actual fields, optional reason, notice limits, output and topic/privacy boundaries; no POST.')
    b.close()
srv.shutdown()
