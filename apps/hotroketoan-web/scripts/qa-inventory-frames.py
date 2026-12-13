"""Check exact web downloads, styled blanks and round-trip input/output using synthetic cells."""
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

stage,chrome=map(Path,argv[1:])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
  page=b.new_page(accept_downloads=True,viewport={'width':390,'height':840})
  faults=[];outside=[]
  page.on('pageerror',lambda e:faults.append(str(e)))
  page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
  page.goto(url+'/inventory.html')
  f=lambda id: page.locator('#inv-'+id)
  out={}
  def read(dl):return load_workbook(BytesIO(dl.value.path().read_bytes()))
  def transfer(target,n,w):
    file=BytesIO();w.save(file)
    f(target).set_input_files(dict(name=n+'.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=file.getvalue()))
  for key,name in [('opening','TonDau'),('moves','NhapXuat')]:
    with page.expect_download() as dl:f(key+'-sample').click()
    w=read(dl);s=w.active
    assert s.title==name and s['A1'].fill.fgColor.type=='rgb'
    assert s.freeze_panes=='A6' and s['A6'].border.bottom.style=='thin'
    assert s['A6'].number_format=='@'
    assert not any(c.value is not None for row in s.iter_rows(min_row=6) for c in row)
    out[key]=w
  s=out['opening'].active
  for j,v in enumerate(['0001','kg',12,13.5],1):s.cell(6,j).value=v
  s=out['moves'].active
  for i,row in enumerate([['2026-11-01','N001',1,'0001','kg','NHAP',5],
            ['2026-11-05','X001',1,'0001','kg','XUAT',3.5]],6):
    for j,v in enumerate(row,1):s.cell(i,j).value=v
  transfer('opening','opening-frame',out['opening'])
  transfer('moves','moves-frame',out['moves'])
  f('period').fill('2026-11');f('run').click();expect(f('status')).to_contain_text('2/2 dòng đã tính')
  with page.expect_download() as dl:f('save').click()
  with closing(read(dl)) as w:
    assert w['NhapXuatTon']['A2'].value=='0001' and w['NhapXuatTon']['F2'].value==13.5
    assert w['NhapXuatTon'].auto_filter.ref=='A1:I2'
    assert [w['DongDaTinh'][k].value for k in ['A2','A3']]==[6,7]
  s['C7']=45000;s['C7'].number_format='yyyy-mm-dd'
  transfer('moves','date-in-frame',out['moves']);f('run').click()
  expect(f('status')).to_contain_text('C7');expect(f('save')).to_be_disabled()
  out['opening'].active['D2']='Không được âm thầm bỏ hàng này'
  transfer('opening','edited-guidance',out['opening']);f('run').click()
  expect(f('status')).to_contain_text('dòng 1–4');expect(f('save')).to_be_disabled()
  assert not faults and not outside,(faults,outside)
  b.close()
  print('2 mẫu tải thực có khung, 1 kết quả 13.5 kg mở lại, đúng dòng 6/7, chặn C7 và hướng dẫn bị sửa.')
server.shutdown()
