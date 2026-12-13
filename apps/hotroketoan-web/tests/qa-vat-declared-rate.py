from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

work=Path(argv[2]).resolve()
before=argv[1]=='before'
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=work))
Thread(target=srv.serve_forever,daemon=True).start()
root=f'http://127.0.0.1:{srv.server_port}'
head=['ngay','so','ky_hieu','mst_ban','mst_mua','trang_thai','tien_hang','tien_thue','tong','ct_hang','ct_thue']
buy=['2025-03-10','00017','TESTA','0000000002','0000000001','NORMAL',6_000_000,600_000,6_600_000,'23','24']
sale=['2025-03-12','00001','TESTS','0000000001','0000000003','NORMAL',10_000_000,500_000,10_500_000,'32','33']
def bytes_for(w):
 b=BytesIO(); w.save(b);return b.getvalue()
def wb(rows,headers):
 w=Workbook();w.active.title='Nguon';w.active.append(headers)
 for r in rows:w.active.append(r)
 return bytes_for(w)
def inp(b,name):
 return {'name':name+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':b}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=str(Path(argv[3]).resolve()), args=['--no-sandbox','--single-process','--disable-gpu'])
 page=b.new_page(accept_downloads=True,viewport={'width':390,'height':840})
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(root+'/') else r.abort())
 page.goto(root+'/vat.html')
 f=lambda x:page.locator('#vat-'+x)
 f('period').fill('2025-Q1');f('ver').select_option('TT80');f('mst').fill('0000000001')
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
 run(wb([sale+['5%']],head+['Thuế suất GTGT']),token='bad')
 if before:
  w=download();v=vals(w);assert (v['30'],v['31'],v['32'],v['33'],v['35'])==(0,0,10_000_000,500_000,500_000)
  assert 'Thuế suất GTGT' not in list(w['Bán ra'].values)[0]
  print('Baseline: 5% posted silently in 32/33 with correct aggregate VAT.');b.close();raise SystemExit(0)
 blocked('cặp mã 01/GTGT TT80 phải là [30]/[31]')
 assert 'Nguon:2' in f('results').inner_text()
 run(wb([sale[:-2]+['30','31','5%']],head+['thue_suat']),token='ok')
 w=download();v=vals(w);assert (v['30'],v['31'],v['32'],v['33'],v['35'])==(10_000_000,500_000,0,0,500_000)
 assert list(w['Bán ra'].values)[1][-1]=='5%'
 f('file-convert').set_input_files(inp(bytes_for(w),'correct'))
 with page.expect_download() as x:f('convert').click()
 assert b'<SoatXetGTGT ' in x.value.path().read_bytes()
 sheet=w['Bán ra'];sheet['J2']='32';sheet['K2']='33'
 rows={c.value:i for i,c in enumerate(w['ChiTieu']['A'],1)}
 # Edit both the source codes and detailed summary consistently, keeping same total and the original source rate.
 for k,x in [('30',0),('31',0),('32',10_000_000),('33',500_000)]:w['ChiTieu'][f'C{rows[k]}']=x
 f('file-convert').set_input_files(inp(bytes_for(w),'tampered'))
 f('convert').click();expect(f('convert-status')).to_contain_text('[30]/[31]')
 run(wb([sale],head),token='legacy')
 w=download();assert vals(w)['32']==10_000_000
 run(wb([sale[:-2]+['30','31','5,0 %']],head+['Thuế suất']),buyer=wb([buy+['5%']],head+['thuế suất']),token='purchase')
 w=download();assert vals(w)['23']==6_000_000 and vals(w)['31']==500_000
 run(wb([sale+['5%','10%']],head+['thuế suất','thue_suat']),token='duplicate')
 expect(f('status')).to_contain_text('lặp cột thuế suất');expect(f('export')).to_be_disabled()
 page.locator('#vat-combined > summary').click()
 f('file').set_input_files(inp(wb([buy+[''],sale+['5%']],head+['Thuế suất']),'combined-bad'))
 f('scope').check();f('run').click();blocked('[30]/[31]')
 assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
 print('8 actual Chromium candidate checks, 3 XLSX reports reopened plus 1 real internal XML; no statutory XML claim.')
 b.close()
