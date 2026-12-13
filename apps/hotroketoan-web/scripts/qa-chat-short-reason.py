"""Run synthetic Hỏi đáp questions on home and /document; no account or live data."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import sys
from io import BytesIO
from docx import Document
from playwright.sync_api import sync_playwright, expect

root=Path(sys.argv[1]).resolve()
chrome=Path(sys.argv[2]).resolve()
mode=sys.argv[3]
class Quiet(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path=='/document':
            self.path='/document.html'
        return super().do_GET()
    def log_message(self,*args): pass

with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server, sync_playwright() as w:
    Thread(target=server.serve_forever,daemon=True).start()
    b=w.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--disable-gpu','--single-process'])
    p=b.new_page()
    for view,route in [(390,'/'),(1366,'/document')]:
        p.set_viewport_size({'width':view,'height':850})
        posts=[]; errors=[]
        p.on('request',lambda r:posts.append(r.url) if r.method=='POST' else None)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('**/api/skill-help',lambda rt:rt.fulfill(json={'available':False}))
        assert p.goto(f'http://127.0.0.1:{server.server_port}'+route).status==200
        p.locator('.sk-chat-launch').click()
        def ask(q):
            feed=p.locator('.sk-chat-message.answer')
            before=feed.count()
            p.locator('.sk-chat-input').fill(q)
            p.locator('.sk-chat-input').press('Enter')
            expect(feed).to_have_count(min(before+1,12))
            return feed.last
        for q in ['Xem cái soạn nè, ví dụ lí do ít quá là cũng ko soạn cho luôn hả', 'Đổi lịch họp, lý do Bận. Vẫn soạn được không?']:
            x=ask(q);print(mode,route,'short:',x.inner_text())
            if mode not in ('base','draft-base'):
                expect(x).to_contain_text('Có bạn nhé. Với công văn thông thường')
                expect(x).to_contain_text('tiêu đề nói rõ')
                expect(x.locator('a')).to_have_attribute('href','/document')
            else: expect(x).not_to_contain_text('Có bạn nhé. Với công văn thông thường')
        z=ask('04/SS-HĐĐT: lý do ngắn có soạn được không?')
        expect(z).not_to_contain_text('Có bạn nhé. Với công văn thông thường')
        expect(z).to_contain_text('04/SS-HĐĐT')
        if mode.startswith('draft'):
            inputs=[
              ('Khách nhắn “Bao giờ có kết quả?” Mình nên trả lời sao?', 'Em chưa có mốc hoàn tất đã xác nhận'),
              ('Khách nhắn bao giờ có kết quả, mình nên trả lời sao?', 'Em chưa có mốc hoàn tất đã xác nhận'),
              ('Viết giúp tin nhắn cho khách cần gấp, nhưng bên mình chưa rà hồ sơ', 'chưa bắt đầu rà hồ sơ'),
              ('Viết giúp tin nhắn cho khách cần gấp, bên mình đang rà hồ sơ', 'Bên em đang rà hồ sơ'),
              ('Viết tin nhắn cho khách cần gấp, bên mình chưa rà hồ sơ xong', 'Em chưa có mốc hoàn tất đã xác nhận'),
              ('Khách nhắn “Bên mình đang rà hồ sơ, khi nào có kết quả?” Mình nên trả lời sao?', 'Em chưa có mốc hoàn tất đã xác nhận'),
              ('Khách nhắn bên mình đang rà hồ sơ, khi nào có kết quả? Mình nên trả lời sao?', 'Em chưa có mốc hoàn tất đã xác nhận'),
              ('Bao giờ có kết quả?', None),
              ('Viết tin nhắn cho khách cần gấp, hồ sơ chậm', 'Em chưa có mốc hoàn tất đã xác nhận'),
              ('Viết công văn cho khách cần gấp, bên mình chưa rà hồ sơ', 'Việc rà soát hồ sơ chưa bắt đầu'),
            ]
            for q,expected in inputs:
                x=ask(q)
                print(mode,route,'draft',q,x.inner_text())
                if mode=='draft' and expected: expect(x).to_contain_text(expected)
                if expected is None: expect(x).not_to_contain_text('Em hiểu anh/chị đang chờ kết quả')
            if mode=='draft':
                assert not any(x in p.locator('.sk-chat-feed').inner_text() for x in ('hôm nay sẽ xong','chắc chắn hoàn tất'))
        expect(ask('Soạn công văn chung có tải PDF không?').locator('a')).to_have_attribute('href','/document')
        if route=='/document':
            p.locator('.sk-chat-close').click()
            f=lambda k:p.locator('#dc-'+k)
            vals={'dossier':'Dời lịch họp','company':'Công ty Thử Giả Lập','taxId':'0123456701',
              'address':'Địa chỉ thử','recipient':'Công ty Đối Tác Thử','representative':'Người Ký Thử',
              'place':'Đồng Nai','date':'2026-12-09','body':'Bận'}
            for k,v in vals.items(): f(k).fill(v)
            f('run').click()
            expect(f('status')).to_contain_text('Đã soạn theo khung hành chính chung')
            with p.expect_download() as dl: f('export').click()
            opened=Document(BytesIO(dl.value.path().read_bytes()))
            text='\n'.join(z.text for z in opened.paragraphs).lower()
            assert 'dời lịch họp' in text and 'bận' in text and 'công ty đối tác thử' in text,text
            print(mode,route,'reopened ordinary Word with one-word reason')
        assert not posts and not errors, (posts,errors)
        p.unroute('**/api/skill-help')
    b.close()
