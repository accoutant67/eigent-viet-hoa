import hashlib, io, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

base,chrome=(Path(p).resolve() for p in sys.argv[1:3])
old="--baseline" in sys.argv

template=base/'htkk-templates/01-gtgt-tt80-842-283-q1-2025.xlsx'
original=load_workbook(template,read_only=True)
assert hashlib.sha256(template.read_bytes()).hexdigest()=='8ee417250cab8a8bd97d0e4bc9e24213fecbf0ef618270a586d02ec99094913f'
assert original['Header']['V46'].value=='=""' and original['Header']['V47'].value is None and original['Header']['V48'].value is None

class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=base))
threading.Thread(target=srv.serve_forever,daemon=True).start()

inputs={'22': '0','23':'20000000','24':'1200000','23a':'2000000','24a':'200000','25':'1000000','26':'2000000','29':'4000000','30':'10000000','31':'500000','base8':'0','tax8':'0','base10':'20000000','tax10':'2000000','32a':'1000000'}
# Independent oracle from manually partitioned purchases, sales and deductions.
# 35m taxable turnover + 2m exempt, 2.5m collected tax less only 1m allowed deduction.
expected_base={'27':35000000,'28':2500000,'32':20000000,'33':2000000,'34':37000000,'35':2500000,'36':1500000}
cells={'22':'L37','27':'J45','28':'L45','32':'J48','33':'L48','34':'J50','35':'L50','36':'L51','40a':'L57','40':'L59','41':'L60','43':'L62'}
cases=[(0,1500000,0),(1499999,1,0),(1500000,0,0),(1500001,0,1),(1900000,0,400000)]

try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':844},accept_downloads=True)
  network=[]
  p.on('request', lambda x: network.append((x.url,x.method)))
  p.goto(f'http://127.0.0.1:{srv.server_port}/lap-to-khai.html')
  f=lambda n:p.locator('#guided-'+n)
  box=lambda k:p.locator(f'#guided-form input[name="{k}"]')
  def fill(values):
   for k,v in values.items():box(k).fill(str(v))
  def download(sel):
   with p.expect_download() as d:f(sel).click()
   stream=Path(d.value.path()).read_bytes()
   return d.value.suggested_filename, stream
  def calculate_preview(want):
   for k,v in want.items():
    text=f('value-'+k)
    expect(text).to_have_text(f'{v:,}'.replace(',','.'))
  f('period').select_option('2025-Q1')
  fill(inputs)
  expect(f('export')).to_be_disabled()
  expect(f('value-40')).to_have_text('—')
  box('scope').check()
  for carry,pay,out in cases:
   box('22').fill(str(carry))
   want={'22':carry,**expected_base,'40a':pay,'40':pay,'41':out,'43':out}
   calculate_preview(want)
   name,payload=download('export')
   assert name=='01-GTGT-TT80-2025-Q1-BAN-DOI-CHIEU.xlsx'
   val=load_workbook(io.BytesIO(payload),data_only=True,read_only=True)
   frm=load_workbook(io.BytesIO(payload),read_only=True)
   assert val.sheetnames==original.sheetnames and len(val.sheetnames)==11
   for k,v in want.items():
    assert val['Tờ khai'][cells[k]].value==v,(carry,k,val['Tờ khai'][cells[k]].value,v)
    if k not in ('32','33'):
     assert frm['Tờ khai'][cells[k]].value==original['Tờ khai'][cells[k]].value
   assert val['Tờ khai']['G8'].value=='Quý 1 năm 2025'
   assert val['Header']['V47'].value=='1' and val['Header']['V48'].value=='2025'
   assert val['Header']['V46'].value is None
   print('QUARTER',carry,'[40]',pay,'[43]',out,'native 11 tabs, formulas retained')
  box('22').fill('')
  expect(f('status')).to_contain_text('Ô trống không phải số 0')
  expect(f('export')).to_be_disabled()
  expect(f('export-review')).to_be_disabled()
  print('BLANK [22] blocked both downloads; explicit zero accepted on native.')
  box('22').fill('0')
  fill({'base8':'10000000','tax8':'800000','annexBase':'10000000','annexCut':'200000'})
  box('reduced').check()
  expect(f('status')).to_contain_text('Chỉ xem')
  expect(f('export')).to_be_disabled()
  expect(f('export-review')).to_be_disabled()
  print('8% stays view-only, even with matching annex amounts.')
  f('period').select_option('2025-03')
  expect(box('22')).to_have_value('')
  expect(box('scope')).not_to_be_checked()
  fill(inputs)
  box('scope').check()
  if not old:
   expect(f('export')).to_be_disabled()
   expect(f('template')).to_have_count(0)
   expect(f('frame-note')).to_contain_text('không dùng tệp quý thay mẫu tháng')
   print('MONTH quarter-template route removed; native disabled.')
  else:
   f('template').set_input_files(template)
   expect(f('export')).to_be_enabled()
   name,payload=download('export')
   assert name=='01-GTGT-TT80-2025-03-BAN-DOI-CHIEU.xlsx'
   val=load_workbook(io.BytesIO(payload),data_only=True,read_only=True)
   frm=load_workbook(io.BytesIO(payload),read_only=True)
   assert all(val['Header'][c].value is None for c in ('V46','V47','V48'))
   assert frm['Header']['V46'].value=='=""'
   assert all(val['Tờ khai'][c].value is None for c in ('G8','L59','L62'))
   assert val.sheetnames==original.sheetnames
   print('BUG month-named native export used archived Q1 template. Period blank, [40]/[43] caches absent.')
  name,payload=download('export-review')
  review=load_workbook(io.BytesIO(payload),data_only=True)
  assert name.endswith('CHI-TIEU-NOI-BO.xlsx')
  assert review.sheetnames==['Chi tieu','Pham vi']
  idx={v[0]:v[2] for v in review['Chi tieu'].values}
  assert idx['[40]']==1500000 and idx['[43]']==0
  assert review['Chi tieu']['C2'].border.bottom.style is not None
  assert 'không phải tờ khai' in review['Pham vi']['A2'].value
  print('MONTH internal review only explicitly named, framed [40]=1,500,000, [43]=0.')
  assert all(m=='GET' and u.startswith(f'http://127.0.0.1:{srv.server_port}/') for u,m in network),network
  b.close()
finally:
 srv.shutdown()
