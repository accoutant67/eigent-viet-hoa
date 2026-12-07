from pathlib import Path
import os
import sys
from urllib.parse import urlsplit
from tempfile import TemporaryDirectory
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright,expect
from shutil import copyfile
url=sys.argv[1].rstrip('/')
parts=urlsplit(url)
assert parts.scheme=='http' and parts.hostname=='127.0.0.1' and not parts.path, 'Use a loopback HTTP server only'


def xml(path,no,rate,date,price,tax,seller='0000000001',buyer='0000000002',model='1',extra=''):
 path.write_text(f'''<HDon><DLHDon><TTChung><NLap>{date}</NLap><SHDon>{no}</SHDon><KHHDon>C26TAA</KHHDon><KHMSHDon>{model}</KHMSHDon><DVTTe>VND</DVTTe></TTChung><NDHDon><NBan><MST>{seller}</MST></NBan><NMua><MST>{buyer}</MST></NMua><DSHHDVu><HHDVu><TSuat>{rate}</TSuat></HHDVu></DSHHDVu><TToan><THTTLTSuat><LTSuat><TSuat>{rate}</TSuat><ThTien>{price}</ThTien><TThue>{tax}</TThue></LTSuat></THTTLTSuat><TgTCThue>{price}</TgTCThue><TgTThue>{tax}</TgTThue><TgTTTBSo>{price+tax}</TgTTTBSo></TToan>{extra}</NDHDon></DLHDon></HDon>''')

with TemporaryDirectory() as temp, sync_playwright() as p:
 d=Path(temp)
 xml(d/'day1.xml','0007','0%','2026-10-01',400000,0)
 xml(d/'day2.xml','0008','KTPVDC','2026-10-02',400000,0)
 xml(d/'purchase.xml','0007','5%','2026-10-02',500000,25000,seller='0000000003',buyer='0000000001')
 xml(d/'another-form.xml','0007','KCT','2026-10-02',300000,0,model='2')
 xml(d/'conflict.xml','7','0%','2026-10-01',440000,0)
 xml(d/'mixed.xml','9','5%','2026-10-03',6000000,510000)
 initial=(d/'mixed.xml').read_text()
 li=''.join(f'<HHDVu><TSuat>{c}</TSuat></HHDVu>' for c in ('5%','8%','10%'))
 gr=''.join(f'<LTSuat><TSuat>{c}</TSuat><ThTien>{b}</ThTien><TThue>{t}</TThue></LTSuat>' for c,b,t in [('5%',1000000,50000),('8%',2000000,160000),('10%',3000000,300000)])
 import re
 complete=re.sub(r'(?<=<DSHHDVu>).*?(?=</DSHHDVu>)',lambda _:li,initial)
 complete=re.sub(r'(?<=<THTTLTSuat>).*?(?=</THTTLTSuat>)',lambda _:gr,complete)
 (d/'mixed.xml').write_text(complete)
 (d/'bad-rates.xml').write_text(complete.replace('<TThue>300000</TThue>','<TThue>299999</TThue>'))
 copyfile(d/'day1.xml',d/'renamed-day1.xml')
 (d/'broken.xml').write_text('<bad>')
 w=Workbook();s=w.active
 s.append(['mau_so','ky_hieu','so','mst_ban','ngay','chieu','trang_thai'])
 for r in [('1','0007','0000000001','2026-10-01','BAN'),('1','0008','0000000001','2026-10-02','BAN'),
           ('2','0007','0000000001','2026-10-02','BAN'),('1','0007','0000000003','2026-10-02','MUA')]:
  model,no,seller,date,side=r
  s.append([model,'C26TAA',no,seller,date,side,'GOC_DA_XAC_NHAN'])
 w.save(d/'coverage.xlsx')
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
 page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':840})
 errors=[]; outbound=[]
 page.route('**/*',lambda route:route.continue_() if route.request.url.startswith(url+'/') else route.abort())
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('request',lambda r:outbound.append(r.url) if not r.url.startswith(url+'/') else None)
 def replay(expect_status, xmls, earlier=None, checklist=None, filename='out.xlsx', mst='0000000001'):
  page.goto(url+'/invoice-cumulative.html')
  page.locator('#ic-mst').fill(mst);page.locator('#ic-period').fill('2026-10')
  page.locator('#ic-xml').set_input_files([d/n for n in xmls])
  if earlier:page.locator('#ic-ledger').set_input_files(d/earlier)
  if checklist:page.locator('#ic-index').set_input_files(d/checklist)
  page.locator('#ic-run').click()
  expect(page.locator('#ic-status')).to_contain_text(expect_status,timeout=10000)
  if filename is None:
   expect(page.locator('#ic-download')).to_be_disabled()
   return None
  with page.expect_download() as e: page.locator('#ic-download').click()
  e.value.save_as(d/filename)
  w=load_workbook(d/filename,read_only=True,data_only=True)
  a={s.title:list(s.values) for s in w};w.close()
  return a

 x=replay('Tạm tính',['day1.xml'],filename='saved.xlsx')
 assert x['TongHop'][4][1:]==(1,'400000','0','400000')
 x=replay('Khớp danh sách đối chứng',['day2.xml','purchase.xml','another-form.xml','renamed-day1.xml'],'saved.xlsx','coverage.xlsx','full.xlsx')
 assert x['TongHop'][3][1:]==(1,'500000','25000','525000')
 assert x['TongHop'][4][1:]==(3,'1100000','0','1100000')
 assert ('BAN','0%',1,400000,0) in x['NhomMaGoc'] and ('BAN','KTPVDC',1,400000,0) in x['NhomMaGoc']
 expect(page.locator('#ic-status')).to_contain_text('1 bản lặp')
 y=replay('Khớp danh sách đối chứng',['day2.xml','purchase.xml','another-form.xml','renamed-day1.xml'],'full.xlsx','coverage.xlsx')
 assert x==y
 # Omit an XML but keep its checklist row: explicit missing + provisional.
 x=replay('Tạm tính',['purchase.xml','another-form.xml'],'saved.xlsx','coverage.xlsx')
 assert len(x['ThieuXML'])==2 and '8' in x['ThieuXML'][1][0]
 x=replay('Tạm tính',['conflict.xml','broken.xml','day2.xml','purchase.xml','another-form.xml'],'saved.xlsx','coverage.xlsx')
 assert len(x['CanRa'])==4 and x['TongHop'][4][1:]==(2,'700000','0','700000')
 replay('không đúng công ty',[],'saved.xlsx',filename=None,mst='0000000005')
 # Change the saved invoice number without changing the digest; then reimport the original.
 tampered=load_workbook(d/"saved.xlsx");tampered["NhatKyXML"]["D2"]="0099";tampered.save(d/"tampered.xlsx");tampered.close()
 replay("cùng dấu XML nhưng khác dữ liệu",["renamed-day1.xml"],"tampered.xlsx",filename=None)
 # Independent raw 5/8/10 split from a single invoice alongside an earlier 0% sale.
 x=replay('Tạm tính',['mixed.xml'],'saved.xlsx')
 assert x['TongHop'][4][1:]==(2,'6400000','510000','6910000')
 assert x['NhomMaGoc'][1:]==[('BAN','0%',1,400000,0),('BAN','5%',1,1000000,50000),('BAN','8%',1,2000000,160000),('BAN','10%',1,3000000,300000)]
 with page.expect_download() as extra:page.locator('#ic-download').click()
 extra.value.save_as(d/'typed.xlsx')
 typed=load_workbook(d/'typed.xlsx',read_only=True)
 assert all(typed['NhomMaGoc'].cell(i,j).data_type=='n' for i in range(2,6) for j in range(4,6));typed.close()
 y=replay('Tạm tính',[],'typed.xlsx',filename='typed2.xlsx')
 assert y==x
 x=replay('1 hóa đơn chưa được cộng theo nhóm thuế',['bad-rates.xml'],'saved.xlsx')
 assert x['NhomMaGoc'][1:]==[('BAN','0%',1,400000,0)] and x['TongHop'][4][3]=='510000'
 assert len(x['NhomCanRa'])==2 and 'không khớp' in x['NhomCanRa'][1][3]
 assert not errors and not outbound,(errors,outbound)
 print('2-day Chromium XML→XLSX→reopen: direction, typed IDs, renamed XML replay idempotent, double count on changed ledger blocked, model separation, no outbound; missing and conflicts stay provisional')
 browser.close()
