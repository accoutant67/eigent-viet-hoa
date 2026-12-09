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
    r=ask('Quyết định bổ nhiệm Giám đốc công ty TNHH 2 thành viên trở lên')
    if opts.baseline:
        expect(r).not_to_contain_text('Hội đồng thành viên')
        print('RED: existing chat gives no source-first guidance for qualified director title.')
    else:
        expect(r.locator('a')).to_have_attribute('href','/document')
        expect(r).to_contain_text('Hội đồng thành viên')
        expect(ask('Thế căn cứ nào?')).to_contain_text('không phải mẫu bắt buộc')
        expect(ask('Cần nhập gì?')).to_contain_text('chức danh mới Giám đốc')
        r=ask('Quyết định nâng lương')
        expect(r).to_contain_text('quyết định nội bộ không thay thỏa thuận')
        expect(ask('Cần nhập những gì?')).to_contain_text('lương cũ, lương mới')
        expect(ask('Có xuất Word được không?')).to_contain_text('dự thảo Word')
        expect(ask('Quyết định bổ nhiệm Giám đốc công ty cổ phần')).not_to_contain_text('Hội đồng thành viên')
        expect(ask('Quyết định bổ nhiệm Phó Giám đốc công ty TNHH 2 thành viên')).not_to_contain_text('Hội đồng thành viên')
        expect(ask('BHXH 600 cần gì?').locator('a')).to_have_attribute('href','/bhxh')
        expect(ask('Cần nhập gì?')).not_to_contain_text('lương cũ')
        ask('Cần nhập quyết định cho CCCD 012345678912')
        expect(p.locator('.sk-chat-feed')).not_to_contain_text('012345678912')
        assert 'POST' not in posts
        print('GREEN: 390px Chromium; exact titles, scoped source/field/Word follow-ups, negatives, topic and privacy verified.')
    b.close()
srv.shutdown()
