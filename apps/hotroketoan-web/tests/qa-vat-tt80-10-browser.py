from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

work=Path(argv[1]).resolve()
before='--baseline' in argv
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=work))
Thread(target=srv.serve_forever,daemon=True).start()
root=f'http://127.0.0.1:{srv.server_port}'
head=['ngay','so','ky_hieu','mst_ban','mst_mua','trang_thai','tien_hang','tien_thue','tong','ct_hang','ct_thue']
buy=['2025-03-10','00017','TESTA','0000000002','0000000001','NORMAL',6_000_000,600_000,6_600_000,'23','24']
sale=['2025-03-12','00001','TESTS','0000000001','0000000003','NORMAL',10_000_000,1_000_000,11_000_000,'32','33']
def bytes_for(w):
 b=BytesIO(); w.save(b);return b.getvalue()
def wb(rows,headers):
 w=Workbook();w.active.title='Nguon';w.active.append(headers)
 for r in rows:w.active.append(r)
 return bytes_for(w)
def inp(b,name):
 return {'name':name+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':b}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=str(Path('bankqa-0300/chrome/chromium').resolve()), args=['--no-sandbox','--single-process','--disable-gpu'])
 page=b.new_page(accept_downloads=True,viewport={'width':390,'height':840})
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(root+'/') else r.abort())
 page.goto(root+'/vat.html')
 f=lambda x:page.locator('#vat-'+x)
 f('period').fill('2025-03');f('ver').select_option('TT80');f('mst').fill('0000000001')
 f('opening').fill('0');f('deduct').fill('600000')
 def run(s, buyer=wb([buy],head), token='test'):
  f('file-buy').set_input_files(inp(buyer,'Mua-'+token));f('file-sell').set_input_files(inp(s,'Ban-'+token));f('scope').check();f('run').click()
 def download():
  expect(f('status')).to_contain_text('Đã điền bảng kê'); f('approve').check()
  with page.expect_download() as d:f('export-xlsx').click()
  return load_workbook(BytesIO(d.value.path().read_bytes()))
 def vals(w):return {x[0]:x[2] for x in list(w['ChiTieu'].values)[1:]}
 def blocked(fragment):
  expect(f('results')).to_contain_text(fragment);expect(f('export-xlsx')).to_be_disabled();expect(f('export')).to_be_disabled()

 def numeric(rate,codes=('32','33'),style='0%'):
  w=Workbook();w.active.title='Nguon';w.active.append(head+['Thuế suất GTGT'])
  w.active.append(sale[:-2]+list(codes)+[rate])
  w.active['L2'].number_format=style
  return bytes_for(w)
 if before:
  for r in ['10%',.10]:
   run(numeric(r,('30','31')),token='baseline-wrong')
   with closing(download()) as w:
    v=vals(w); assert (v['30'],v['31'],v['32'],v['33'],v['35'],v['36'])==(10_000_000,1_000_000,0,0,1_000_000,400_000)
  print("Baseline: source explicitly 10%, why [30]=10m/[31]=1m? Download wrongly allowed; totals remain unchanged.")
  b.close();raise SystemExit(0)
 for r,sty in [('10%', 'General'),('10,0%', 'General'),(.10,'0.00%'),(.1,'0.000%')]:
  run(numeric(r,('30','31'),sty),token='deny'); blocked('01/GTGT TT80 dùng [32]/[33]')
  run(numeric(r,('32','33'),sty),token='correct')
  with closing(download()) as w:
   v=vals(w);assert (v['30'],v['31'],v['32'],v['33'],v['35'],v['36'])==(0,0,10_000_000,1_000_000,1_000_000,400_000)
 for r,sty in [(.1,'General'),(.1,'0"%"'),(.099,'0%')]:
  run(numeric(r,('30','31'),sty),token='unproven')
  with closing(download()) as w:assert vals(w)['30']==10_000_000
 run(numeric(.1),token='fresh')
 with closing(download()) as w:
  assert list(w['Bán ra'].values)[1][-1]=='10%'
  valid=bytes_for(w)
  w['Bán ra']['J2']='30';w['Bán ra']['K2']='31'
  rows={c.value:i for i,c in enumerate(w['ChiTieu']['A'],1)}
  for k,num in [('30',10_000_000),('31',1_000_000),('32',0),('33',0)]:w['ChiTieu'][f'C{rows[k]}']=num
  wrong=bytes_for(w)
 f('file-convert').set_input_files(inp(valid,'valid'))
 with page.expect_download() as x:f('convert').click()
 assert b'<SoatXetGTGT ' in x.value.path().read_bytes()
 f('file-convert').set_input_files(inp(wrong,'misclassified'));f('convert').click()
 expect(f('convert-status')).to_contain_text('[32]/[33]')
 print("14 Chromium checks: four declared forms blocked and correct forms reopen, three ambiguous controls, fresh Excel provenance and good/bad internal XML conversion.")
 b.close()
