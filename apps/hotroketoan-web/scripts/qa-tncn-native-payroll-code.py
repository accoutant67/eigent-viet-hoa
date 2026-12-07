"""Browser QA. Run with CHROMIUM_PATH=<binary>; args: static-root before|after."""
import sys,os
from pathlib import Path
from io import BytesIO
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass

header=['thang','cccd','ho_ten','thu_nhap_chiu_thue_da_xac_minh','ma_bang_luong','thue_da_khau_tru','thuc_lanh']
def fixture(name, rows):
 w=Workbook(); s=w.active; s.append(['Dữ liệu tổng hợp kiểm thử']); s.append(header)
 for k,(month,who,c,style,base) in enumerate(rows,3):
  s.append([month,who,'Nhân vật giả lập',base,c,0,base])
  s.cell(k,5).number_format=style
 f=BytesIO(); w.save(f)
 return dict(name=name+'.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=f.getvalue())

person='000000000001'; other='000000000002'; m='2025-01'; later='2025-02'
def row(code,fmt='General',base=10000000,month=m,who=person):
 return (month,who,code,fmt,base)
masked=row(1,'0000'); alias=row('0001'); plain=row(1); unrelated=row('D2',base=3000000,month=later)
cases={
 'alias-cross-file':([ [masked,unrelated],[alias] ],(1,3000000),['MA_DINH_DANG','DA_CONG','MA_MO_HO']),
 'dual-possible-keys':([[masked,alias,plain,unrelated]],(1,3000000),['MA_DINH_DANG','MA_MO_HO','MA_MO_HO','DA_CONG']),
 'unrelated-scope':([[masked,row('0001',month=later),row('0001',who=other)]],(2,20000000),['MA_DINH_DANG','DA_CONG','DA_CONG']),
 'plain-and-text-padded-established':([[plain,alias]],(2,20000000),['DA_CONG','DA_CONG']),
 'true-text-duplicates':([[alias],[alias]],(0,0),['TRUNG','TRUNG']),
}
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=sys.argv[1]))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 for key,(files,(count,total),codes) in cases.items():
  if sys.argv[2]=='before' and key!='alias-cross-file': continue
  b=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--single-process','--disable-gpu'])
  pg=b.new_page(accept_downloads=True,viewport={'width':390,'height':844}); outbound=[]
  pg.route('**/*',lambda req:req.continue_() if req.request.url.startswith(url) and req.request.method=='GET' else (outbound.append(req.request.url),req.abort()))
  pg.goto(url+'tncn.html')
  el=lambda n:pg.locator('#tncn-'+n)
  el('file').set_input_files([fixture(f'case-{i}',x) for i,x in enumerate(files)])
  el('year').fill('2025');el('run').click()
  expect(el('trace')).to_be_enabled()
  def get(k):
   with pg.expect_download() as d: el(k).click()
   return list(load_workbook(BytesIO(Path(d.value.path()).read_bytes()),data_only=True)['KetQua'].values)[1:]
  lines=get('trace')
  assert not outbound,outbound
  if sys.argv[2]=='before':
   totals=get('download');assert totals[0][3]==23000000 and totals[0][6]==3 and [x[5] for x in lines[:3]]==['1','D2','0001'],(totals,lines)
   print('old: same displayed 0001 counted twice; 3 rows, 23m');b.close();continue
  observed=[x[10] or x[9] for x in lines]
  assert observed==codes,(key,observed,lines)
  if count:
   sums=get('download');assert sum(x[3] for x in sums)==total and sum(x[6] for x in sums)==count
  else: expect(el('download')).to_be_disabled()
  if codes[0]=='MA_DINH_DANG':
   assert 'E3' in lines[0][11] and '0001' in lines[0][11] and lines[0][5]=='1'
  print(key,count,total,observed);b.close()
