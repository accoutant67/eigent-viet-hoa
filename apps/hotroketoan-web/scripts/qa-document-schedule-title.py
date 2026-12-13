"""Run 390px local document UI using generated inputs only; download/open Word."""
from pathlib import Path
from sys import argv
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from io import BytesIO
from docx import Document
from playwright.sync_api import sync_playwright,expect
stage,chrome=map(Path,argv[1:3]);own=Path(__file__).resolve().parent
patched='--patched' in argv
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def translate_path(self,path):
  address=path.split('?')[0].lstrip('/')
  if patched and address=='document-core.js':return str(Path(argv[4])/address)
  if patched and address=='document.html':return str(Path(argv[4])/address)
  return super().translate_path(path)
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
  pageErrors=[];outside=[]
  p.on('pageerror',lambda e:pageErrors.append(str(e)))
  p.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
  p.goto(url+'/document.html')
  f=lambda k:p.locator('#dc-'+k)
  fill={'company':'Công ty Thử Giả Lập','taxId':'0123456701','address':'Địa chỉ thử','recipient':'Công ty Đối Tác Thử',
    'representative':'Người Ký Thử','place':'Đồng Nai','date':'2026-12-08'}
  for key,v in fill.items():f(key).fill(v)
  form_body='Người phụ trách đi công tác, xin dời lịch sang 18/12.'
  def submit(title, body, note='',number='123/CV-THU'):
   f('dossier').fill(title);f('body').fill(body);f('notice').fill(note)
   if f('number').is_visible():f('number').fill(number)
   f('run').click()
  def reopen():
   with p.expect_download() as w:f('export').click()
   file=w.value
   assert file.suggested_filename=='VAN_BAN_HANH_CHINH.docx',file.suggested_filename
   return Document(BytesIO(file.path().read_bytes()))
  submit('Dời lịch làm việc',form_body)
  expect(f('status')).to_contain_text('Đã soạn theo khung hành chính chung' if patched else 'Chưa có mẫu đã đối chiếu')
  if patched:
   result=reopen()
   body='\n'.join(z.text for z in result.paragraphs)
   header='\n'.join(cell.text for t in result.tables for row in t.rows for cell in row.cells)
   assert all(k in body for k in ['Kính gửi: Công ty Đối Tác Thử','Người phụ trách đi công tác.','Công ty kính đề nghị xem xét dời lịch sang 18/12.']),body
   assert all(k in header for k in ['CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM','Số: 123/CV-THU','V/v: Dời lịch làm việc','ngày 08 tháng 12 năm 2026']),header
   assert '18/12/2026' not in body
  else: expect(f('export')).to_be_hidden()
  print('USER title and downloaded docx before/after:',f('status').inner_text())
  submit('Đổi lịch họp','Bận.')
  expect(f('status')).to_contain_text('Đã soạn theo khung hành chính chung' if patched else 'Chưa có mẫu đã đối chiếu')
  if patched:
   assert 'Do có việc bận, kính đề nghị xem xét đổi lịch họp.' in [z.text for z in reopen().paragraphs]
  print('SHORT reason accepted without artificial minimum:',f('status').inner_text())
  for title,body,note,warning in [
   ('Dời lịch làm việc',form_body,'Thông báo số 03/TB-CQT','Đã có mã mẫu hoặc số thông báo'),
   ('Dời lịch làm việc','Theo thông báo của Cục Thuế, xin dời lịch sang 18/12.','','nhập mã mẫu hoặc số thông báo'),
   ('Dời lịch',form_body,'','Ghi tên văn bản cụ thể'),
   ('Dời lịch làm việc','','','Thiếu nội dung'),
  ]:
   submit(title,body,note)
   expect(f('export')).to_be_hidden()
   expect(f('status')).not_to_contain_text('Đã soạn theo khung hành chính chung')
   if patched:expect(f('status')).to_contain_text(warning)
   print('NO UNVERIFIED EXPORT',title,note,f('status').inner_text())
  submit('Công văn đề nghị dời lịch làm việc',form_body)
  expect(f('status')).to_contain_text('Đã soạn theo khung hành chính chung')
  assert 'Người phụ trách đi công tác' in '\n'.join(z.text for z in reopen().paragraphs)
  print('Existing explicit letter still exports correctly')
  assert not pageErrors and not outside,(pageErrors,outside)
  b.close()
finally:srv.shutdown()
