import os
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect


class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def fill(template,rows,hidden=()):
 b=load_workbook(BytesIO(template));s=b.active
 for i,row in enumerate(rows,2):
  for j,value in enumerate(row,1):s.cell(i,j).value=value
 for row in hidden:s.row_dimensions[row].hidden=True
 f=BytesIO();b.save(f);return f.getvalue()

def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=sys.argv[1]))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/journal.html'
  p.goto(url)
  def dl(sel):
   with p.expect_download() as d:p.locator(sel).click()
   return d.value.path().read_bytes()
  base,accounts,legs=[dl('#jour-sample-'+k) for k in ('posts','accounts','legs')]
  acc=fill(accounts,[('111',20000,0),('156',0,0),('411',0,20000)])
  a=('2026-07-09','CT-0007',1,'156','411',45000)
  late=('2026-07-21','CT-7',2,'156','411',80000)
  def run(posts,accounts,msg=None):
   p.fill('#jour-period','2026-07')
   for id,data in [('posts',posts),('accounts',accounts)]:
    p.locator('#jour-'+id).set_input_files({'name':id+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data})
   expect(p.locator('#jour-export')).to_be_disabled()
   p.locator('#jour-run').click()
   if msg:
    expect(p.locator('#jour-status')).to_contain_text(msg)
    expect(p.locator('#jour-export')).to_be_disabled()
    return
   expect(p.locator('#jour-status')).to_contain_text('Đã đối chiếu')
   return load_workbook(BytesIO(dl('#jour-export')))
  hidden=fill(base,[a,late],(3,))
  if '--expected-defect' in sys.argv:
   old=run(hidden,acc)
   assert list(old['Can doi'].values)[-1][3:7]==(125000,125000,145000,145000)
   print('BASE: hidden row added 80000 VND.')
   return
  run(hidden,acc,'Nhật ký · dòng Excel 3: có dữ liệu ở dòng đang ẩn')
  hidden_acc=fill(accounts,[('111',20000,0),('156',0,0),('411',0,20000)],(4,))
  run(fill(base,[a]),hidden_acc,'Danh mục tài khoản · dòng Excel 4: có dữ liệu ở dòng đang ẩn')
  run(fill(legs,[('2026-07-09','CT-0007',1,'156','Nợ',45000),
                 ('2026-07-09','CT-0007',2,'411','Có',45000)],(3,)),acc,
      'Nhật ký · dòng Excel 3: có dữ liệu ở dòng đang ẩn')
  full=run(fill(base,[a,late],(24,)),acc)
  assert list(full['Can doi'].values)[-1][3:7]==(125000,125000,145000,145000)
  same=run(fill(base,[a,late]),acc)
  assert all(list(full[k].values)==list(same[k].values) for k in same.sheetnames)
  intended=run(fill(base,[a]),acc)
  s=intended['Can doi']
  assert list(s.values)[-1][3:7]==(45000,45000,65000,65000)
  assert s['D2'].border.bottom.style=='thin' and s.freeze_panes=='A2'
  assert s.auto_filter.ref=='A1:G4' and s['D3'].data_type=='n'
  assert intended['Pham vi']['A1'].border.bottom.style=='thin'
  print('CANDIDATE holds hidden physical rows in paired, legs, account inputs; visible-only framed result 45k / 65k; blank-hidden and visible-full unchanged.')
  b.close()
 server.shutdown()
if __name__=='__main__':main()
