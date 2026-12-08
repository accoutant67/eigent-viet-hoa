"""Local synthetic XLSX regression. Arguments: baseline dir, candidate dir, Chromium."""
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

def fill(template,rows):
 b=load_workbook(BytesIO(template));s=b.active
 for i,row in enumerate(rows,2):
  for j,value in enumerate(row,1):s.cell(i,j).value=value
 f=BytesIO();b.save(f);return f.getvalue()

def main():
 baseline,candidate,chromium=sys.argv[1:]
 servers=[ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=Path(path).resolve())) for path in (baseline,candidate)]
 for server in servers:Thread(target=server.serve_forever,daemon=True).start()
 urls=[f'http://127.0.0.1:{server.server_port}' for server in servers]
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=chromium,args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  p.route('**/*',lambda r:r.continue_() if r.request.method=='GET' and any(r.request.url.startswith(u+'/') for u in urls) else r.abort())
  p.goto(urls[0]+'/journal.html')
  def dl(sel):
   with p.expect_download() as d:p.locator(sel).click()
   return d.value.path().read_bytes()
  base,accounts,legs=[dl('#jour-sample-'+k) for k in ('posts','accounts','legs')]
  acc=fill(accounts,[('111',20000,0),('156',0,0),('411',0,20000)])
  a=('2026-07-09','CT-0007',1,'156','411',45000)
  late=('2026-07-21','ct-0007',2,'156','411',80000)
  independent=('2026-07-15','OTHER',1,'111','411',1000)
  def run(template,rows,held=False):
   p.fill('#jour-period','2026-07')
   for id,data in [('posts',fill(template,rows)),('accounts',acc)]:
    p.locator('#jour-'+id).set_input_files({'name':id+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data})
   expect(p.locator('#jour-export')).to_be_disabled()
   p.locator('#jour-run').click()
   if held:
    expect(p.locator('#jour-status')).to_contain_text('Chưa xuất được')
    expect(p.locator('#jour-export')).to_be_disabled()
    return p.locator('#jour-result').inner_text()
   expect(p.locator('#jour-status')).to_contain_text('Đã đối chiếu')
   return load_workbook(BytesIO(dl('#jour-export')))
  old=run(base,[a,late])
  assert list(old['Can doi'].values)[-1][3:5]==(125000,125000)
  print('BASE: CT-0007 Jul09 / ct-0007 Jul21 falsely both accepted; native XLSX totals debit/credit 125000.')
  p.goto(urls[1]+'/journal.html')
  for order in ([a,late,independent],[late,a,independent]):
   text=run(base,order,True)
   assert 'Dòng đạt: 1' in text and text.count('Cùng số chứng từ nhưng khác ngày')==2
   assert 'dòng dữ liệu 2' in text and 'dòng dữ liệu 3' in text
  text=run(legs,[('2026-07-09','CT-0007',1,'156','Nợ',45000),
                 ('2026-07-21','ct-0007',2,'411','Có',45000)],True)
  assert 'Cùng số chứng từ nhưng khác ngày' in text
  # Keep distinct text codes distinct even if one retains a leading zero.
  distinct=[a,('2026-07-21','CT-7',2,'156','411',80000)]
  original=run(base,distinct)['Can doi']
  assert list(original.values)[-1][3:5]==(125000,125000)
  # Same ID/different lines on same date remains valid.
  good=[a,('2026-07-09','ct-0007',2,'156','411',80000),independent]
  framed=run(base,good)
  s=framed['Can doi']; vals=list(s.values)
  assert framed.sheetnames==['Can doi','Pham vi']
  assert vals[-1][3:7]==(126000,126000,146000,146000) and s.freeze_panes=='A2'
  assert s.auto_filter.ref=='A1:G4' and vals[2][3]==125000 and s['A3'].value=='156'
  print('Candidate holds both conflict rows independent of order, unrelated row retained, split legs unchanged; exact distinct IDs + same-date lines accepted and framed XLSX reopened 126000 postings /146000 close each side.')
  b.close()
 for server in servers:server.shutdown()
if __name__=='__main__':main()
