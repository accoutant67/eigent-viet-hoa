from io import BytesIO
from pathlib import Path
import os
import sys
from zipfile import ZipFile
import xml.etree.ElementTree as ET
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright

NS={'x':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
SAMPLES=(
 ('#jour-sample-posts','Nhat ky',['ngay','chung_tu','dong','tai_khoan_no','tai_khoan_co','so_tien']),
 ('#jour-sample-legs','Nhat ky',['ngay','chung_tu','dong','tai_khoan','ben','so_tien']),
 ('#jour-sample-accounts','Danh muc',['tai_khoan','du_no_dau','du_co_dau']))
def check_blank(buf,title,heads):
 s=load_workbook(BytesIO(buf)).active
 assert s.title==title and list(c.value for c in s[1])==heads
 assert s.max_row==25 and s.freeze_panes=='A2' and s.max_column==len(heads),(s.max_row,s.max_column)
 assert s['A1'].font.bold and s['A1'].fill.fgColor.rgb=='FF17466D'
 assert s['A2'].number_format=='@'
 with ZipFile(BytesIO(buf)) as z:
  xml=ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
  rows=xml.findall('./x:sheetData/x:row',NS)[1:]
  assert len(rows)==24
  assert all(len(r)==len(heads) and all(len(c)==0 for c in r) for r in rows)
 assert all(c.value is None and c.border.bottom.style=='thin'
            for row in s.iter_rows(min_row=2) for c in row)

def fill(template, rows):
 b=load_workbook(BytesIO(template));s=b.active
 for i,row in enumerate(rows,2):
  for j,v in enumerate(row,1):s.cell(i,j).value=v
 f=BytesIO();b.save(f);return f.getvalue()

def run(url, mode):
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  p.goto(url.rstrip('/')+'/journal.html')
  def dl(sel):
   with p.expect_download() as d:p.locator(sel).click()
   return d.value.path().read_bytes()
  templates=[]
  for selector,title,heads in SAMPLES:
   buf=dl(selector)
   if mode=='before':
    s=load_workbook(BytesIO(buf)).active
    assert s.max_row==1 and s['A1'].border.bottom.style is None
   else:check_blank(buf,title,heads)
   templates.append(buf)
  if mode=='before':
   print('BASE: 3 input templates contain only headers, no bordered blank rows.')
   return

  def uploads(journal,amounts,period='2026-07',warn=False):
   p.fill('#jour-period',period)
   for sel,body in [('#jour-posts',journal),('#jour-accounts',amounts)]:
    p.locator(sel).set_input_files({'name':sel[1:]+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':body})
   p.locator('#jour-run').click()
   from playwright.sync_api import expect
   import re
   expect(p.locator("#jour-status")).to_have_text(re.compile(r"^(?!Đang kiểm…$).+"),timeout=5000)
   if warn:
    assert p.locator('#jour-export').is_disabled()
    p.locator('#jour-confirm input').check()
   assert p.locator('#jour-export').is_enabled(),p.locator('#jour-status').inner_text()
   return load_workbook(BytesIO(dl('#jour-export')),data_only=True)

  journal=fill(templates[0],[['2026-07-09','0007',1,'00111','411',45000],['2026-07-09','0007',2,'00111','411',45000]])
  b=uploads(journal,fill(templates[2],[['00111',10,0],['411',0,10]]),warn=True)
  assert b.sheetnames==['Can doi','Pham vi'];s=b['Can doi']
  assert s.freeze_panes=='A2' and s.auto_filter.ref=='A1:G3'
  assert [s[f'{c}4'].value for c in 'ABCDEFG']==['TONG',10,10,90000,90000,90010,90010]
  assert s['D4'].font.bold and s['D4'].number_format=='#,##0'
  assert s['A2'].value=='00111' and s['A2'].data_type=='s' and s['D2'].data_type=='n' and s['D2'].value==90000
  assert b['Pham vi']['A1'].value=='Kỳ' and b['Pham vi']['B1'].value=='2026-07'
  assert b['Pham vi']['B4'].alignment.wrap_text

  journal=fill(templates[1],[['2026-07-09','0007',1,'00111','Nợ',45000],['2026-07-09','0007',2,'411','Có',45000]])
  s=uploads(journal,fill(templates[2],[['00111',None,None],['411',None,None]]))['Can doi']
  assert [s[f'{c}4'].value for c in 'ABCDEFG']==['TONG',None,None,45000,45000,None,None]
  print(mode,'3 blank layouts; pair and legs round trip; totals, text codes and warning control verified.')
  if mode=='draft':
   b0=Workbook(); sheet=b0.active;sheet.title='S03a-DNN'
   sheet.append(['Đơn vị: GIẢ LẬP'])
   sheet.append([None,None,None,None,None,None,'Mẫu số S03a-DNN'])
   sheet.append([None,None,'SỔ NHẬT KÝ CHUNG'])
   sheet.append(['Đơn vị tính: VND'])
   sheet.append(['Ngày, tháng ghi sổ','Chứng từ',None,'Diễn giải','Đã ghi Sổ Cái','STT dòng','Số hiệu TK đối ứng','Số phát sinh',None])
   sheet.append([None,'Số hiệu','Ngày, tháng',None,None,None,None,'Nợ','Có'])
   sheet.append(['A','B','C','D','E','G','H',1,2])
   for i,row in enumerate([['2026-07-09','0007','2026-07-09','Mua hàng','x',1,'00111',45000,0],[None,None,None,'Đối ứng','x',2,'411',0,45000]],8):
    for j,v in enumerate(row,1):sheet.cell(i,j).value=v
   f=BytesIO();b0.save(f)
   b=uploads(f.getvalue(),fill(templates[2],[['00111',None,None],['411',None,None]]))
   t=b['Dong nguon S03a']
   assert t['A1'].value=='Tệp nguồn' and t['E2'].value=='0007' and t['K2'].value==45000
   assert t.freeze_panes=='A2'
   print('draft trace preserved',b.sheetnames,t['E2'].value,t['K2'].value)
  browser.close()
if __name__=='__main__':
 run(sys.argv[1], 'draft' if '--draft' in sys.argv else 'public')
