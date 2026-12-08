from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from sys import argv
from pathlib import Path
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

BASE,CANDIDATE,CHROMIUM=(Path(arg).resolve() for arg in argv[1:4])
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def put(buf,row,fmt=None):
 book=load_workbook(BytesIO(buf));s=book.active
 for i,v in enumerate(row,1):s.cell(6,i).value=v
 if fmt:s[fmt[0]].number_format=fmt[1]
 f=BytesIO();book.save(f);return f.getvalue()

def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=BASE))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=str(CHROMIUM),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/inventory.html'
  def dl(s):
   with p.expect_download() as d:p.locator(s).click()
   return d.value.path().read_bytes()
  p.goto(url)
  opening=dl('#inv-opening-sample'); moves=dl('#inv-moves-sample')
  for data in (opening,moves):
   s=load_workbook(BytesIO(data)).active
   assert s['A6'].value is None and s['A6'].border.bottom.style=='thin'
  a=['0001','kg',10,13.5]
  b=['2026-07-09','0007',1,'0001','kg','NHAP',3.5]
  def run(ao,bo,msg=None):
   p.fill('#inv-period','2026-07')
   for id,data in [('opening',ao),('moves',bo)]:
    p.locator('#inv-'+id).set_input_files({'name':id+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data})
   expect(p.locator('#inv-save')).to_be_disabled()
   p.locator('#inv-run').click()
   if msg:
    expect(p.locator('#inv-status')).to_contain_text(msg)
    expect(p.locator('#inv-save')).to_be_disabled()
    return
   expect(p.locator('#inv-status')).to_contain_text('1/1 dòng đã tính')
   result=load_workbook(BytesIO(dl('#inv-save')))
   s=result['NhapXuatTon']
   assert s['F2'].value==13.5 and s['F2'].data_type=='n'
   assert s['A2'].value=='0001' and s['A2'].data_type=='s'
   assert s['I2'].value=='Khớp'
   assert result['DongDaTinh']['A2'].value==6 and result['DongDaTinh']['C2'].value=='0007'
   return result
  unsafe=put(moves,b,('G6','0.0 "g"'))
  old=run(put(opening,a),unsafe)
  assert all(sheet['A1'].border.bottom.style is None and sheet.freeze_panes is None for sheet in old)
  print('BASE accepts G6 displayed grams as declared kg; reopens false Khớp at 13.5 kg.')
  for name in ('inventory.html','inventory-ui.js','inventory-frame.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=CANDIDATE/n))
  p.goto(url)
  run(put(opening,a),unsafe,'G6: ô số lượng hiển thị g nhưng cột đơn vị khai kg')
  run(put(opening,a,('C6','0.0 "g"')),put(moves,b),'C6: ô số lượng hiển thị g nhưng cột đơn vị khai kg')
  run(put(opening,a,('D6','0.0 "lbs"')),put(moves,b),'D6: ô số lượng hiển thị lb nhưng cột đơn vị khai kg')
  for style in ('General','0.0 "kg"','0.0 "kilogram"'):
   new=run(put(opening,a),put(moves,b,('G6',style)))
   assert all(sheet['A1'].border.bottom.style=='thin' and sheet.freeze_panes=='A2' for sheet in new)
   assert new['NhapXuatTon']['F2'].border.bottom.style=='thin'
   assert new['DongDaTinh']['C2'].number_format=='@'
   assert new['PhamVi'].auto_filter.ref is None
   assert all(list(new[s].values)==list(old[s].values) for s in old.sheetnames)
  run(put(opening,a),put(moves,b,('G6','0%')),'G6: cột số lượng đang có định dạng phần trăm')
  run(put(opening,a),put(moves,b,('G6','dd/mm/yyyy')),'G6: cột số lượng đang có định dạng ngày/giờ')
  print('Candidate holds explicit unit mismatch G6/C6/D6; baseline % and date still held; native bordered inputs reimport and 13.5 numeric/0001 text receive normal/joined-unit controls.')
  browser.close()
 server.shutdown()
if __name__=='__main__':main()
