import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import Workbook,load_workbook
from openpyxl.styles import Border, Side
from playwright.sync_api import sync_playwright,expect

class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def check_frame(sheet,header,cell):
 assert sheet.freeze_panes==f'A{header+1}',sheet.freeze_panes
 assert sheet[f'A{header}'].fill.fgColor.rgb=='FF17466D'
 assert sheet[cell].border.left.style=='thin' and sheet[cell].border.bottom.style=='thin'

def main(base,chrome_path):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=str(chrome_path.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':852},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/bctc.html'
  def download(selector):
   with p.expect_download() as pending:p.locator(selector).click()
   return load_workbook(BytesIO(pending.value.path().read_bytes()))
  def samples():
   p.locator('summary').first.click()
   return [download('#bctc-sample-'+k) for k in ['source','mapping']]
  failed=[]; errors=[]
  p.on('response',lambda r: failed.append((r.url,r.status)) if r.status>=400 else None)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  for id in ('bctc-demo','bctc-demo-fill','closing-demo','closing-mismatch','annual-book-run','annual-book-save'):
   assert p.locator('#'+id).count()==0,id
  assert p.locator('script[src*="synthetic-export-jobs"]').count()==0
  def closing_template(kind):
   with p.expect_download() as pending:p.locator('#closing-tpl-'+kind).click()
   file=pending.value
   assert file.suggested_filename.startswith('MAU_TRONG_KET_CHUYEN_')
   book=load_workbook(BytesIO(file.path().read_bytes()))
   assert book.active.max_row==1 and book.active['A1'].value=='entity'
   assert all(c.value is not None for c in book.active[1])
  p.locator('#ket-chuyen summary').click()
  for kind in ['b02','postings','balance']:closing_template(kind)
  p.locator('#ket-chuyen summary').click()
  assert not failed and not errors,(failed,errors)
  source,mapping=samples()
  assert all(c.value in (None,'') for sh in [source.active,mapping.active] for row in sh.iter_rows(min_row=2) for c in row)
  for book,sheet,end in [(source,'Can doi','G25'),(mapping,'Phan loai','C25')]:
   assert book.sheetnames==[sheet]
   assert book.active.max_row==25 and book.active[end].value in (None,'')
   check_frame(book.active,1,end)
   assert book.active['A2'].number_format=='@'
  def set_file(id,book):
   f=BytesIO();book.save(f)
   p.locator('#bctc-'+id).set_input_files({'name':id+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':f.getvalue()})
  # 100,000 opening asset/equity, +50,000 equal equity contribution in period.
  def put(ws,row,vals):
   for i,v in enumerate(vals,1):ws.cell(row,i).value=v
  put(source.active,2,['0001',100000,0,50000,0,150000,0])
  put(source.active,3,['411',0,100000,0,50000,0,150000])
  put(source.active,4,['642',0,0,10000,10000,0,0])
  put(mapping.active,2,['0001','TAI_SAN','THONG_THUONG'])
  put(mapping.active,3,['411','VON_CHU_SO_HUU','THONG_THUONG'])
  put(mapping.active,4,['642','KQKD_DA_KET_CHUYEN','THONG_THUONG'])
  def run():
   p.fill('#bctc-business','Đơn vị giả lập nội bộ');p.fill('#bctc-period','2025')
   set_file('source',source);set_file('mapping',mapping)
   p.locator('#bctc-confirm').check();p.locator('#bctc-run').click()
  run()
  expect(p.locator('#bctc-status')).to_contain_text('Đã đối chiếu khớp')
  b=download('#bctc-download');assert b.sheetnames==['Soat xet','Truy vet','KQKD da ket chuyen']
  for sheet,h,cell in [('Soat xet',4,'C5'),('Truy vet',1,'G2'),('KQKD da ket chuyen',1,'E2')]:check_frame(b[sheet],h,cell)
  assert b['Soat xet']['B3'].value.startswith('SOÁT XÉT NỘI BỘ')
  for coord,v in [('B5',100000),('C5',150000),('C7',150000),('C8',0)]:
   assert b['Soat xet'][coord].value==v and b['Soat xet'][coord].data_type=='n'
  assert b['Truy vet']['A2'].value=='0001' and b['Truy vet']['A2'].data_type=='s'
  assert b['KQKD da ket chuyen']['D2'].value==10000
  # Pick an original framed worksheet and fill exactly the mapped six blanks.
  p.locator('summary').nth(1).click()
  template=Workbook();tp=template.active;tp.title='Mau noi bo'
  cellmap=Workbook()
  cellmap.active.append(['sheet','group','label_cell','label','opening','closing'])
  for row,(group,label) in enumerate([('TAI_SAN','Tài sản'),('NO_PHAI_TRA','Nợ phải trả'),('VON_CHU_SO_HUU','Vốn chủ sở hữu')],2):
   tp[f'A{row}']=label
   for col in 'ABC':tp[f'{col}{row}'].border=Border(bottom=Side(style='thin'))
   cellmap.active.append([tp.title,group,f'A{row}',label,f'B{row}',f'C{row}'])
  tp['C5']='=C3+C4'
  set_file('template',template);set_file('cells',cellmap)
  filled=download('#bctc-fill').active
  assert (filled['B2'].value,filled['C2'].value,filled['C4'].value)==(100000,150000,150000)
  assert filled['C5'].value=='=C3+C4' and filled['C2'].border.bottom.style=='thin'
  assert tp['C2'].value is None and not failed and not errors,(failed,errors)
  print('Template upload: six mapped VND cells, original borders and formula retained; no public demo or missing scripts.')

  source.active['F2']=150001
  run();expect(p.locator('#bctc-download')).to_be_disabled()
  expect(p.locator('#bctc-status')).to_contain_text('Chưa đủ điều kiện xuất')
  print('Candidate: 2 framed inputs reopened + reimported; 3 report sheets reopened; 100000 → 150000 numeric, 0001 text, 1-VND mismatch blocks export.')
  browser.close()
 server.shutdown()
if __name__=='__main__':
 p=argparse.ArgumentParser()
 for arg in ['base','chrome']:p.add_argument('--'+arg,type=Path,required=True)
 a=p.parse_args();main(a.base,a.chrome)
