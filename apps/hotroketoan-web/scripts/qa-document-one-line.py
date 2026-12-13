"""Run 390px local document UI using generated inputs only; download/open Word."""
import os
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
  if patched and address=='document-core.js':return str(Path(os.environ['SOAN_OVERLAY'])/address)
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
  def submit(title, body, note='',number='123/CV-THU'):
   f('dossier').fill(title);f('body').fill(body);f('notice').fill(note)
   if f('number').is_visible():f('number').fill(number)
   f('run').click()
  def reopen():
   with p.expect_download() as w:f('export').click()
   file=w.value
   assert file.suggested_filename=='VAN_BAN_HANH_CHINH.docx',file.suggested_filename
   return Document(BytesIO(file.path().read_bytes()))

  src='Bên em đã đối chiếu 02 phiếu mã 000045, mong quý đơn vị phản hồi trước ngày 18/12 nhé.'
  name='Công văn đề nghị đối chiếu chứng từ'
  submit(name,src,number='126')
  expect(f('status')).to_contain_text('Đã soạn theo khung hành chính chung')
  opened=reopen()
  body=[z.text for z in opened.paragraphs]
  assert [s for s in body if '000045' in s or 'phản hồi' in s]==(['Công ty đã đối chiếu 02 phiếu mã 000045.','Công ty kính mong quý đơn vị phản hồi trước ngày 18/12.'] if patched else ['Công ty đã đối chiếu 02 phiếu mã 000045, mong quý đơn vị phản hồi trước ngày 18/12.']),body
  header='\n'.join(cell.text for t in opened.tables for row in t.rows for cell in row.cells)
  assert 'Số: 126' in header and 'ngày 08 tháng 12 năm 2026' in header and '18/12/2026' not in '\n'.join(body),(body,header)
  print('WORD MAIN:',body)
  for seq in [
   'Đối tác cho biết, mong quý đơn vị phản hồi trước ngày 18/12.',
   'Công ty ghi nhận lời nhắn “Đã nhận, mong quý đơn vị phản hồi trước ngày 18/12.”',
   'Công ty đã đối chiếu 02 phiếu, mong phản hồi trước ngày 18/12.',
  ]:
   submit(name,seq,number='126')
   assert (seq+'.' if seq.endswith('”') else seq) in [z.text for z in reopen().paragraphs],seq
   print('UNCHANGED narrative:',seq)
  for doc,raw,note in [(name,src,'Thông báo số 03/TB-CQT'),('Công văn nộp tờ khai 01/GTGT',src,''),(name,'', '')]:
   submit(doc,raw,note,number='126')
   if '01/GTGT' in doc:
    expect(f('export')).to_have_text('Tải bảng rà soát Word')
    with p.expect_download() as w:f('export').click()
    checklist=Document(BytesIO(w.value.path().read_bytes()))
    text='\n'.join(z.text for z in checklist.paragraphs)
    assert 'KHÔNG DÙNG NỘP THAY HỒ SƠ' in text and '000045' not in text,text
    print('REVIEW CHECKLIST ONLY:',f('status').inner_text())
   else:
    expect(f('export')).to_be_hidden()
    print('BLOCKED:',f('status').inner_text())
  assert not pageErrors and not outside,(pageErrors,outside)
  b.close()
finally:srv.shutdown()
