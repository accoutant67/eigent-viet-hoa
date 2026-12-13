from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import argparse
import os
from playwright.sync_api import sync_playwright, expect

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def verify(base, candidate=None):
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=browser.new_page(viewport={'width':390,'height':850},bypass_csp=bool(candidate))
        calls=[]
        p.route('**/api/skill-help',lambda route: (calls.append((route.request.method,route.request.post_data)),route.fulfill(json={'available':True} if route.request.method=='GET' else {'text':'Hướng dẫn công khai thử nghiệm.'})))
        if candidate:
            for name in ('help-chat-dialogue-core.js','help-chat-dialogue.js'):
                p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=candidate/n))
        p.goto(f'http://127.0.0.1:{server.server_port}/')
        p.locator('.sk-chat-launch').click()
        def ask(q):
            p.locator('.sk-chat-input').fill(q)
            p.locator('.sk-chat-input').press('Enter')
            return p.locator('.sk-chat-message.answer').last
        first=ask('Rà quyết toán TNDN như thế nào?')
        expect(first.locator('a')).to_have_attribute('href','/tndn')
        second=ask('Vậy file này nộp được chưa?')
        if not candidate:
            expect(second.locator('a')).to_have_attribute('href','/tncn')
            expect(second).to_contain_text('TNCN hoặc TNDN')
            print('BASE: TNDN → generic follow-up says TNCN or TNDN and links to /tncn.')
            return
        expect(second.locator('a')).to_have_attribute('href','/tndn')
        expect(second).to_contain_text('chỉ để đối chiếu số liệu TNDN')
        expect(second).not_to_contain_text('TNCN')
        expect(ask('Thế còn xuất Excel?').locator('a')).to_have_attribute('href','/tndn')
        law=ask('Thông tư nào áp dụng?')
        expect(law.locator('a').last).to_have_attribute('href','/tra-luat#tndn')
        ask('Cảm ơn bạn')
        expect(ask('Vậy tải ở đâu?').locator('a')).to_have_attribute('href','/tndn')
        expect(ask('Còn TNCN thì sao?').locator('a')).to_have_attribute('href','/tncn')
        expect(ask('File này có dùng để nộp được không?').locator('a')).to_have_attribute('href','/tncn')
        for compare in ('So sánh quyết toán TNCN và TNDN','Cả hai TNCN và TNDN thì có nộp được chưa?'):
            expect(ask('Rà nguồn TNDN').locator('a')).to_have_attribute('href','/tndn')
            both=ask(compare)
            expect(both.locator('a')).to_have_count(2)
            assert [both.locator('a').nth(i).get_attribute('href') for i in range(2)]==['/tncn','/tndn']
            expect(ask('Thế nộp được chưa?').locator('a')).to_have_count(0)
        expect(ask('Quyết toán thuế gồm những gì?')).to_contain_text('TNCN hay TNDN')
        expect(ask('Thế nộp được chưa?').locator('a')).to_have_count(0)
        number='012345678912'
        ask('TNCN của '+number)
        expect(p.locator('.sk-chat-feed')).not_to_contain_text(number)
        expect(ask('Tải nhạc hay được không?').locator('a')).to_have_count(0)
        assert not [item for item in calls if item[0]=='POST']
        bh=ask('BHXH 600 nhập được chưa?')
        bh.locator('.sk-chat-ai').click()
        expect(p.locator('.sk-chat-message.answer').last).to_contain_text('Hướng dẫn công khai thử nghiệm.')
        import json
        assert [json.loads(payload) for method,payload in calls if method=='POST']==[{'topic':'bhxh','intent':'verify'}]
        print('CANDIDATE: TNDN retained across four follow-ups and law guide, explicit TNCN switches, ambiguous case asks, both-tax comparisons are not pinned; private input not echoed; only explicit BHXH opt-in sends allowed intent to local mock.')
        browser.close()
    server.shutdown()

if __name__=='__main__':
    import sys
    verify(Path(sys.argv[1]),Path(sys.argv[2]))
