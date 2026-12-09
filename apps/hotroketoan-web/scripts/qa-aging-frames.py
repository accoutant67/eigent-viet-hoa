from io import BytesIO
import os
import sys
from zipfile import ZipFile
import xml.etree.ElementTree as ET
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

NS={'x':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}

def put(buf, rows, fmt=None):
 b=load_workbook(BytesIO(buf));s=b.active
 for i,row in enumerate(rows,2):
  for j,v in enumerate(row,1):s.cell(i,j).value=v
 if fmt:s[fmt[0]].number_format=fmt[1]
 out=BytesIO();b.save(out);return out.getvalue()

def main():
 url=sys.argv[1]+'/aging.html'
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(sys.argv[1]+'/') and r.request.method=='GET' else r.abort())
  def dl(sel):
   with p.expect_download() as ev:p.locator(sel).click()
   return ev.value.path().read_bytes()
  def samples():
   return [dl(s) for s in ('#aging-demo-invoices','#aging-demo-payments')]
  p.goto(url)
  debt,paid=samples()
  heads=[('Cong no',['id_cong_no','ma_khach','ngay_ghi_nhan','han_thanh_toan','so_phai_thu']),
         ('Khoan thu',['id_khoan_thu','id_cong_no','ngay_thu','so_da_thu'])]
  for buf,(title,hs) in zip((debt,paid),heads):
   s=load_workbook(BytesIO(buf)).active
   assert s.title==title and [c.value for c in s[1]]==hs
   assert s.max_row==25 and s.max_column==len(hs) and s.freeze_panes=='A2'
   assert s['A1'].font.bold and s['A2'].number_format=='@' and s.cell(2,len(hs)).number_format=='General'
   assert all(c.value is None and c.border.bottom.style=='thin' for row in s.iter_rows(min_row=2) for c in row)
   with ZipFile(BytesIO(buf)) as z:
    rows=ET.fromstring(z.read('xl/worksheets/sheet1.xml')).findall('./x:sheetData/x:row',NS)[1:]
    assert len(rows)==24 and all(len(r)==len(hs) and all(len(c)==0 for c in r) for r in rows)

  d=[('00123','0009','2026-03-01','2026-03-20',100000),
     ('123','0008','2026-03-01','2026-04-01',30000),
     ('FUT','0007','2026-04-01','2026-04-10',50000)]
  pay=[('0001','00123','2026-03-15',45000),('0002','00123','2026-04-01',20000)]
  p.fill('#aging-date','2026-03-31')
  def submit(a,b, msg):
   for id,data in [('#aging-invoices',a),('#aging-payments',b)]:
    p.locator(id).set_input_files({'name':id[1:]+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data})
   assert p.locator('#aging-export').is_disabled()
   p.locator('#aging-confirm').check()
   p.locator('#aging-run').click()
   expect(p.locator('#aging-status')).to_contain_text(msg)
  submit(put(debt,d),put(paid,pay),'2 khoản')
  book=load_workbook(BytesIO(dl('#aging-export')),data_only=True)
  assert book.sheetnames==['Tuoi no','Pham vi','Vet khoan thu','No ngoai ngay chot']
  s=book['Tuoi no']; by={r[2]:r for r in s.values}
  assert by['00123'][6:9]==(100000,45000,55000)
  assert by['123'][6:9]==(30000,0,30000)
  assert s.freeze_panes=='A2' and s.auto_filter.ref=='A1:K3' and s['G2'].number_format=='#,##0'
  assert s['C2'].data_type=='s' and s['G2'].data_type=='n'
  summary=book['Pham vi']
  assert tuple(summary[f'B{i}'].value for i in (4,5,6))==(130000,45000,85000)
  assert not summary.auto_filter.ref and summary['B6'].font.bold
  assert book['Vet khoan thu']['H3'].value==0 and book['Vet khoan thu']['F3'].value==20000
  assert book['No ngoai ngay chot']['F2'].value==50000
  print('candidate 2 exact blank layouts, reopened totals 130000/45000/85000; preserved zero IDs, date scope and 4 sheets')
  submit(put(debt,d),put(paid,pay,('D2','mm/dd/yyyy')),'D2')
  expect(p.locator('#aging-status')).to_contain_text('ngày/giờ')
  assert p.locator('#aging-export').is_disabled()
  submit(put(debt,d,('E2','mm/dd/yyyy')),put(paid,pay),'E2')
  expect(p.locator('#aging-status')).to_contain_text('ngày/giờ')
  assert p.locator('#aging-export').is_disabled()
  masked=[('0001',123,'2026-03-15',45000),pay[1]]
  submit(put(debt,d),put(paid,masked,('B2','00000')),'B2')
  expect(p.locator('#aging-status')).to_contain_text('Văn bản')
  assert p.locator('#aging-export').is_disabled()
  print('three stale exports blocked: receipt/date, debt/date, padded numeric receipt ID')
  browser.close()
if __name__=='__main__':main()
