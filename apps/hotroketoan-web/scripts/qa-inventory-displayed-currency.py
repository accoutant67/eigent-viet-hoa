from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
import os
from pathlib import Path
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

def put(buf,row,fmt=None):
 book=load_workbook(BytesIO(buf));s=book.active
 for i,v in enumerate(row,1):s.cell(6,i).value=v
 if fmt:s[fmt[0]].number_format=fmt[1]
 f=BytesIO();book.save(f);return f.getvalue()

def main():
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=Path(os.environ['SKILL_INV_BASE']).resolve()))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=os.environ['SKILL_TEST_CHROMIUM'],args=['--no-sandbox','--single-process','--disable-gpu'])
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
  unsafe=put(moves,b,('G6','"USD "0.0'))
  old=run(put(opening,a),unsafe)
  assert old['NhapXuatTon']['F2'].value==10+3.5
  assert old['NhapXuatTon']['F2'].border.bottom.style=='thin'
  print("BASE silently counts USD-formatted G6=3.5 as kg; false 13.5 kg and Khớp in bordered XLSX.")
  import sys
  if '--base' in sys.argv:return
  overview='release' if '--prior' not in sys.argv else '../qa2230-A/release'
  for name in ('inventory.html','inventory-ui.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=Path(os.environ['SKILL_INV_CANDIDATE']).resolve()/n))
  p.goto(url)
  for style in ('"USD "0.0','0.0" ₫"','[$€-407]0.0','[$VND-42A]0.0'):
   run(put(opening,a),put(moves,b,('G6',style)),'G6: cột số lượng đang hiển thị đơn vị tiền')
  run(put(opening,a,('C6','"USD "0.0')),put(moves,b),'C6: cột số lượng đang hiển thị đơn vị tiền')
  run(put(opening,a,('D6','0.0" ₫"')),put(moves,b),'D6: cột số lượng đang hiển thị đơn vị tiền')
  for style in ('General','0.0 "kg"','[$-42A]0.0','0.0 "Kiện"','#,##0.0_₫'):
   new=run(put(opening,a),put(moves,b,('G6',style)))
   assert all(sheet['A1'].border.bottom.style=='thin' and sheet.freeze_panes=='A2' for sheet in new)
   assert all(list(new[s].values)==list(old[s].values) for s in old.sheetnames)
  signed='0.0;[Red]"USD "0.0;"VND "0.0'
  conditional='[>=7]"USD "0.0;[<0]"EUR "0.0;0.0'
  if '--prior' in sys.argv:
   run(put(opening,a),put(moves,b,('G6',signed)),'G6: cột số lượng đang hiển thị đơn vị tiền')
   print('PRIOR candidate falsely blocks positive 3.5 although currency appears only in unused sections.')
   return
  for fmt in (signed,conditional,'0.0"; kiện";[Red]"USD "0.0;0.0'):
   new=run(put(opening,a),put(moves,b,('G6',fmt)))
   assert new['NhapXuatTon']['F2'].value==13.5
   assert new['NhapXuatTon']['F2'].border.bottom.style=='thin'
  opening_zero=a.copy();opening_zero[2]=0
  close_zero=a.copy();close_zero[3]=0
  bneg=b.copy();bneg[6]=-3.5
  bhigh=b.copy();bhigh[6]=7
  run(put(opening,opening_zero,('C6','"USD "0.0;0.0')),put(moves,b),'C6: cột số lượng đang hiển thị đơn vị tiền')
  run(put(opening,opening_zero,('C6',signed)),put(moves,b),'C6: cột số lượng đang hiển thị đơn vị tiền')
  run(put(opening,close_zero,('D6',signed)),put(moves,b),'D6: cột số lượng đang hiển thị đơn vị tiền')
  run(put(opening,a),put(moves,bneg,('G6',signed)),'G6: cột số lượng đang hiển thị đơn vị tiền')
  run(put(opening,a),put(moves,bhigh,('G6',conditional)),'G6: cột số lượng đang hiển thị đơn vị tiền')
  run(put(opening,a),put(moves,b,('G6','0%')),'G6: cột số lượng đang có định dạng phần trăm')
  run(put(opening,a),put(moves,b,('G6','0.0 "g"')),'G6: ô số lượng hiển thị g nhưng cột đơn vị khai kg')
  print('Active positive/conditional >=7, negative and zero incl two-section all held, dormant currency ignored.')
  print('CANDIDATE holds exact G6/C6/D6 for explicit currencies; actual reopen preserves 13.5 numeric, 0001/0007 strings and four frames on control. Prior guards remain.')
  browser.close()
 server.shutdown()
if __name__=='__main__':main()
