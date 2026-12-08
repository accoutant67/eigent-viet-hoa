from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os, sys
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def verify(base,candidate=None):
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=b.new_page(viewport={'width':390,'height':850})
        calls=[]
        p.route('**/api/skill-help',lambda rt: (calls.append(rt.request.method),rt.fulfill(json={'available':False})))
        if candidate:
            for name in ('help-chat-dialogue-core.js','help-chat-dialogue.js'):
                p.route('**/'+name+'*',lambda rt,_req,n=name:rt.fulfill(path=candidate/n))
        p.goto(f'http://127.0.0.1:{server.server_port}/')
        p.locator('.sk-chat-launch').click()
        def ask(q):
            p.locator('.sk-chat-input').fill(q)
            p.locator('.sk-chat-input').press('Enter')
            return p.locator('.sk-chat-message.answer').last
        expect(ask('Giải trình hóa đơn làm sao?').locator('a')).to_have_attribute('href','/document')
        reply=ask('Thế viết thế nào?')
        if not candidate:
            expect(reply.locator('a')).to_have_attribute('href','/document')
            expect(reply).to_contain_text('Bạn cứ gõ yêu cầu')
            print('BASE: after document guidance, simple follow-up “Thế viết thế nào?” repeats generic feature instructions and provides no phrasing.')
            return
        expect(reply.locator('a')).to_have_attribute('href','/document')
        expect(reply).to_contain_text('Ví dụ')
        expect(reply).to_contain_text('[sự việc đã xảy ra]')
        expect(reply).not_to_contain_text('hóa đơn')
        expect(reply).to_contain_text('mẫu bắt buộc')
        expect(reply.locator('.sk-chat-ai')).to_have_count(0)
        reason=ask('Do nhà cung cấp gửi hóa đơn muộn, viết sao cho khéo?')
        expect(reason).to_contain_text('Nhà cung cấp gửi hóa đơn muộn hơn dự kiến')
        expect(reason).not_to_contain_text('nhận được')
        genuine=ask('Đơn vị nhận hóa đơn muộn từ nhà cung cấp, viết sao?')
        expect(genuine).to_contain_text('Đơn vị nhận được hóa đơn từ nhà cung cấp muộn hơn dự kiến')
        expect(reason.locator('a')).to_have_attribute('href','/document')
        expect(reason).not_to_contain_text('đã bổ sung')
        for q in ('Không phải nhà cung cấp gửi hóa đơn muộn, viết sao?',
                  'Tôi không biết nhà cung cấp gửi hóa đơn muộn, viết sao?',
                  'Nhà cung cấp gửi hóa đơn đúng hạn nhưng bên mình xử lý muộn, viết sao?',
                  '“Nhà cung cấp gửi hóa đơn muộn”, viết sao?'):
            r=ask(q)
            expect(r).not_to_contain_text('nhận được hóa đơn từ nhà cung cấp muộn hơn dự kiến')
            expect(r).not_to_contain_text('Nhà cung cấp gửi hóa đơn muộn hơn dự kiến')
        expect(ask('Còn nộp mẫu nào bắt buộc?').locator('a')).to_have_attribute('href','/tra-luat#van-ban')
        expect(ask('Thế viết sao nếu khách chưa trả tiền?')).to_contain_text('đừng gửi thông tin')
        # A different context must not leak the drafting example.
        expect(ask('Soạn văn bản bổ nhiệm thế nào?').locator('a')).to_have_attribute('href','/document')
        expect(ask('Thế viết thế nào?')).not_to_contain_text('hóa đơn')
        expect(ask('BHXH 600 cần gì?').locator('a')).to_have_attribute('href','/bhxh')
        expect(ask('Thế viết thế nào?')).not_to_contain_text('[sự việc đã xảy ra]')
        ask('Viết giúp mình 012345678912')
        expect(p.locator('.sk-chat-feed')).not_to_contain_text('012345678912')
        assert 'POST' not in calls
        b.close()
        print('CANDIDATE: example and one explicit intent accepted; legal, unknown reason, switched topic and privacy controls pass without external POST.')
    server.shutdown()

if __name__=='__main__':
    verify(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 else None)
