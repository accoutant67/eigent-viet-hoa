import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
HEAD=['ngay','so','ky_hieu','mst_ban','mst_mua','trang_thai','tien_hang','tien_thue','tong','ct_hang','ct_thue']
BUY=('2025-03-10','0007','A25X','0000000002','0000000001','NORMAL',1,1,2,'23','24')
SELL=('2025-03-15','0008','A25X','0000000001','0000000003','NORMAL',500000,50000,550000,'32','33')
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_):pass
def xlsx(title,row,fmt=None,rate=None):
 b=Workbook();s=b.active;s.title=title
 s.append(HEAD+(['Thuế suất GTGT'] if rate is not None else []));s.append(list(row)+([rate] if rate is not None else []))
 if fmt:s[fmt[0]].number_format=fmt[1]
 if rate is not None:s['L2'].number_format='0%'
 f=BytesIO();b.save(f);return f.getvalue()
def main(base,tile,chrome):
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
 Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  browser=w.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  url=f'http://127.0.0.1:{server.server_port}/vat.html'
  count=lambda:len(p.locator('#vat-results tbody tr').all())
  export=p.locator('#vat-export-xlsx')
  def load(buy,sell):
   p.fill('#vat-period','2025-03');p.locator('#vat-ver').select_option('TT80')
   p.fill('#vat-mst','0000000001');p.fill('#vat-opening','0');p.fill('#vat-deduct','1')
   for suffix,buf in [('buy',buy),('sell',sell)]:
    p.locator('#vat-file-'+suffix).set_input_files({'name':suffix+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf})
   p.locator('#vat-scope').check();p.locator('#vat-run').click()
  def dl():
   expect(p.locator('#vat-status')).to_contain_text('Đã điền bảng kê')
   p.locator('#vat-approve').check()
   with p.expect_download() as d:export.click()
   return load_workbook(BytesIO(d.value.path().read_bytes()))
  p.goto(url)
  sales=xlsx('Ban',SELL)
  load(xlsx('Mua',BUY,('G2','0%')),sales)
  original=dl()
  old={str(r[0]):r[2] for r in list(original['ChiTieu'].values)[1:]}
  assert old['23']==1 and old['34']==500000
  print('BASE accepts G2 represented as 100% (stored 1) for VND [23], hides native data type.')
  for name in ('vat.html','vat-ledger.js','vat.js','vat-input.js'):
   p.route('**/'+name+'*',lambda route,_req,n=name:route.fulfill(path=tile/n))
  p.goto(url)
  for side,title,row,addr in [('buy','Mua',BUY,'G2'),('buy','Mua',BUY,'H2'),('sell','Ban',SELL,'I2')]:
   data=xlsx(title,row,(addr,'0.0%'))
   load(data if side=='buy' else xlsx('Mua',BUY),data if side=='sell' else sales)
   expect(p.locator('#vat-status')).to_contain_text(f'{title}!{addr}')
   expect(export).to_be_disabled()
   expect(p.locator('#vat-export')).to_be_disabled()
  load(xlsx('Mua',BUY,('G2','0"%"')),sales)
  candidate=dl()
  for name in candidate.sheetnames:assert list(candidate[name].values)==list(original[name].values)
  assert candidate['ChiTieu']['A1'].border.bottom.style=='thin'
  assert candidate['Mua vào']['B2'].value=='0007' and candidate['Mua vào']['B2'].data_type=='s'
  def convert_book(book,bad=False):
   if bad:book['Mua vào']['G2'].number_format='0%'
   raw=BytesIO();book.save(raw)
   p.locator('#vat-file-convert').set_input_files({'name':'ledger.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':raw.getvalue()})
   if bad:
    events=[];p.on('download',lambda d:events.append(d))
    p.locator('#vat-convert').click()
    expect(p.locator('#vat-convert-status')).to_contain_text('Mua vào!G2')
    assert not events
   else:
    with p.expect_download() as received:p.locator('#vat-convert').click()
    assert received.value.suggested_filename.endswith('_XML_NOI_BO.xml')
  convert_book(candidate)
  convert_book(candidate,bad=True)
  print('Candidate exact G2/H2/I2 VND exceptions disable output; quoted percent literal control retains prior exact framed output.')
  reduced=('2025-03-15','0008','A25X','0000000001','0000000003','NORMAL',500000,25000,525000,'30','31')
  load(xlsx('Mua',BUY),xlsx('Ban',reduced,rate=.05))
  ordinary=dl()
  totals={str(r[0]):r[2] for r in list(ordinary['ChiTieu'].values)[1:]}
  assert totals['30']==500000 and totals['31']==25000
  load(xlsx('Mua',BUY),sales)
  dl()
  p.locator('#vat-session input[type=text]').fill('Synthetic VAT scope')
  phrase=p.locator('#vat-session input[type=password]')
  phrase.fill('synthetic fixture password safe')
  p.get_by_role('button',name='Lưu phiên đã mã hóa').click()
  expect(p.locator('#vat-session [role=status]')).to_contain_text('Đã lưu phiên cục bộ')
  p.reload()
  expect(p.get_by_label('Chọn phiên đã lưu').locator('option')).to_have_count(2)
  sel=p.get_by_label('Chọn phiên đã lưu')
  opt=sel.locator('option').nth(1).get_attribute('value')
  sel.select_option(opt)
  phrase.fill('synthetic fixture password safe')
  p.get_by_role('button',name='Mở phiên').click()
  expect(p.locator('#vat-session [role=status]')).to_contain_text('Đã mở phiên')
  expect(export).to_be_disabled()
  p.locator('#vat-run').click();after=dl()
  final={str(r[0]):r[2] for r in list(after['ChiTieu'].values)[1:]}
  assert final==old
  print('Same-device reload and encrypted restore recalculates original scope and [23]/[34] unchanged; not cumulative.')
  browser.close()
 server.shutdown()
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,required=True)
 p.add_argument('--candidate',type=Path,required=True);p.add_argument('--chromium',type=Path,required=True)
 a=p.parse_args();main(a.base,a.candidate,a.chromium)
