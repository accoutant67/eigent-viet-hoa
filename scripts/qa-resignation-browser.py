"""Exercise exact screenshot title, a source check, downloadable Word and PDF preview."""
from functools import partial
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from subprocess import check_output
from sys import argv
from threading import Thread
from docx import Document
from playwright.sync_api import expect, sync_playwright

dist,chrome,pdf,out=map(Path,argv[1:5])
real='--real' in argv
pdf_url='https://congbao.cdnchinhphu.vn/180507251028987904/2026/3/5/468971-1772684381_v1_1772690833_signed.pdf'
ordinary_pdf='https://datafiles.chinhphu.vn/cpp/files/vbpq/2020/03/30.signed.pdf'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=dist.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{srv.server_port}'
with sync_playwright() as w:
    b=w.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'127.0.0.1,localhost'} if real and os.environ.get('HTTPS_PROXY') else None,executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    p=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    p.add_init_script("window.print=()=>{window.printCalled=true}")
    calls=[];err=[]
    p.on('request',lambda req:calls.append((req.url,req.method,req.post_data,req.headers)))
    p.on('pageerror',lambda error:err.append(str(error)))
    if not real:p.route(pdf_url,lambda route:route.fulfill(path=pdf,headers={'content-type':'application/pdf','access-control-allow-origin':'*'}))
    p.route(ordinary_pdf,lambda route:route.fulfill(status=503,headers={'access-control-allow-origin':'*'}))
    p.goto(base+'/document.html')
    el=lambda k:p.locator('#dc-'+k)
    # Exact attached title, without other values or pressing a search button.
    el('dossier').fill('Đơn xin nghỉ việc')
    expect(el('resign-fields')).to_be_visible()
    for k in ('taxId','address','representative','notice','number','hr-box'):expect(el(k)).to_be_hidden()
    assert p.locator('body').evaluate('(el)=>el.scrollWidth <= innerWidth')
    expect(el('resign-source')).to_contain_text('Đã đối chiếu nguồn Công báo',timeout=16000)
    assert [(u,m,d) for u,m,d,_ in calls if not u.startswith(base)]==[(pdf_url,'GET',None)]
    assert next(h for u,m,d,h in calls if u==pdf_url).get('referer') is None
    el('run').click();expect(el('status')).to_contain_text('họ tên người làm đơn')
    for k,v in {'resignEmployee':'Người Lao Động Thử','company':'Công ty Mẫu','resignLast':'2026-12-30','place':'Đồng Nai','date':'2026-12-09'}.items():el(k).fill(v)
    el('run').click();expect(el('status')).to_contain_text('Đã đối chiếu nguồn và soạn đơn')
    with p.expect_download() as d:el('export').click()
    assert d.value.suggested_filename=='DON_XIN_NGHI_VIEC.docx'
    out.mkdir(exist_ok=True,parents=True)
    d.value.save_as(out/'resignation.docx')
    par=[x.text for x in Document(BytesIO(d.value.path().read_bytes())).paragraphs]
    exact=['ĐƠN XIN NGHỈ VIỆC','Kính gửi: Công ty Mẫu','NGƯỜI LÀM ĐƠN','Người Lao Động Thử']
    assert all(x in par for x in exact) and all('Mã số thuế' not in x and 'Lý do:' not in x and 'Người đại diện' not in x for x in par)
    assert any('30/12/2026' in x for x in par) and 'Đồng Nai, ngày 09 tháng 12 năm 2026' in par
    el('format').select_option('pdf');el('body').fill('Việc gia đình')
    el('run').click();expect(el('export')).to_have_text('In / lưu PDF');el('export').click()
    assert p.evaluate('window.printCalled===true')
    pdf_path=out/'resignation.pdf'
    p.pdf(path=str(pdf_path),prefer_css_page_size=True)
    rendered=check_output(['pdftotext','-layout',str(pdf_path),'-'],text=True)
    assert all(x in rendered for x in exact+['Việc gia đình']) and 'Bạn cần soạn văn bản gì?' not in rendered
    assert rendered.count('\f')==1
    el('resignLast').fill('2026-12-08');el('run').click()
    expect(el('status')).to_contain_text('không được trước')
    expect(el('export')).to_be_hidden()
    el('dossier').fill('Dời lịch làm việc')
    expect(el('resign-fields')).to_be_hidden();expect(el('taxId')).to_be_visible()
    el('representative').fill('Người Ký Thử');el('recipient').fill('Nơi Nhận Thử');el('format').select_option('docx')
    el('body').fill('Bận.')
    el('run').click();expect(el('status')).to_contain_text('khung hành chính chung')
    with p.expect_download() as d:el('export').click()
    assert d.value.suggested_filename=='VAN_BAN_HANH_CHINH.docx'
    assert not err,err
    assert [(u,m,d) for u,m,d,_ in calls if not u.startswith(base)]==[(pdf_url,'GET',None),(ordinary_pdf,'GET',None)]
    if not real:
      p.unroute(pdf_url);p.route(pdf_url,lambda route:route.fulfill(body='not source',headers={'content-type':'application/pdf','access-control-allow-origin':'*'}))
      el('dossier').fill('Đơn xin thôi việc');expect(el('resign-source')).to_contain_text('Chưa kiểm tra trực tuyến được')
      el('resignLast').fill('2026-12-30');el('run').click()
      expect(el('status')).to_contain_text('chưa xác minh lại nguồn trực tuyến')
      expect(el('export')).to_be_visible()
    b.close()
srv.shutdown()
print(('Real endpoint' if real else 'Pinned source with route and mismatched-source control') + ': recognized after title; only public GET, reopened DOCX, 1-page PDF and general-letter control.')
