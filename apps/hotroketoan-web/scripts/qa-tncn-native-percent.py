import os,sys
from pathlib import Path
from io import BytesIO
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect
header=['thang','cccd','thuc_lanh','ho_ten','thu_nhap_chiu_thue_da_xac_minh','thue_da_khau_tru','ma_bang_luong']
jan=['2025-01','000000000001',9800000,'Nhân vật giả A',10000000,200000,'L01']
feb=['2025-02','000000000001',10955000,'Nhân vật giả A',11000000,45000,'L02']
cases={ 'general':(None,None,None), 'taxable_pct':(4,1,'0%'), 'withheld_pct':(5,0,'0.00%'), 'net_pct':(2,.08,'0%'), 'literal_quote':(5,45000,'#,##0" %"'), 'literal_escape':(5,45000,r'#,##0\%'), 'zero_vnd':(5,0,'General')}
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=sys.argv[1]))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
phase=sys.argv[2]
with sync_playwright() as p:
 def make():
  pg=b.new_page(accept_downloads=True, viewport={'width':390,'height':844})
  calls=[]
  pg.route('**/*',lambda route: route.continue_() if route.request.url.startswith(url+'/') and route.request.method=='GET' else (calls.append(route.request.url),route.abort()))
  pg.goto(url+'/tncn.html')
  return pg,calls
 for name,(i,v,style) in cases.items():
  b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--disable-gpu'])
  pg,calls=make()
  w=Workbook(); s=w.active; s.append(['QA']); s.append(header); s.append(jan); s.append(feb)
  if i is not None:
   s.cell(4,i+1).value=v; s.cell(4,i+1).number_format=style
  buf=BytesIO();w.save(buf)
  pg.locator('#tncn-file').set_input_files({'name':name+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf.getvalue()})
  pg.locator('#tncn-year').fill('2025');pg.locator('#tncn-run').click()
  expect(pg.locator('#tncn-download')).to_be_enabled()
  out={}
  for k in ('download','trace'):
   with pg.expect_download() as d: pg.locator('#tncn-'+k).click()
   out[k]=list(load_workbook(BytesIO(Path(d.value.path()).read_bytes()),data_only=True)['KetQua'].values)
  last=out['trace'][-1]; total=out['download'][1]
  if name in ('general','literal_quote','literal_escape'):
   assert total[3:9]==(21000000,245000,20755000,2,2,0) and last[9]=='DA_CONG',(name,total,last)
  elif name=='zero_vnd':
   assert total[3:9]==(21000000,200000,20755000,2,2,0) and last[9]=='DA_CONG',(name,total,last)
  elif phase=='after':
   assert total[3:9]==(10000000,200000,9800000,1,1,1) and last[9:11]==('CAN_RA','SO') and f'{chr(65+i)}4 có định dạng phần trăm' in last[11],(name,total,last)
  elif name=='taxable_pct':
   assert total[3]==10000001 and last[9]=='DA_CONG',(name,total,last)
  elif name=='withheld_pct':
   assert total[4]==200000 and last[9]=='DA_CONG',(name,total,last)
  print(name,total[3:9],last[9:12])
  assert not calls,calls;b.close()
