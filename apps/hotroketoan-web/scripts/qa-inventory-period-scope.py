import io,sys
from decimal import Decimal
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import TemporaryDirectory
from openpyxl import Workbook,load_workbook
from playwright.sync_api import expect,sync_playwright

base=Path(sys.argv[1]).resolve()
chrome=Path(sys.argv[2]).resolve()
fixed='--baseline' not in sys.argv[3:]
tmp=TemporaryDirectory(prefix='qa-stock-period-')
root=Path(tmp.name)

def book(name,h,rows):
 w=Workbook();s=w.active;s.append(h)
 for r in rows:s.append(r)
 path=root/(name+'.xlsx');w.save(path);return path
opening=['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu']
movement=['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong']
nov=book('nov-open',opening,[['0007','Cái',10,None]])
dec=book('dec-open',opening,[['0007','Cái',100,101]])
mnov=book('nov-moves',movement,[['2026-11-12','PN-0001',1,'0007','Cái','NHAP',2]])
mdec=book('dec-moves',movement,[['2026-12-01','PN-0021',1,'0007','Cái','NHAP',1]])
fold=book('dec-fraction-opening',opening,[['0007','Cái',10.125,"9.498"],['0008','Cái',1,0],['0009','Cái',1,None]])
fldm=book('dec-fraction-movements',movement,[
 ['2026-12-01','PN-0061',1,'0007','Cái','NHAP',2.375],
 ['2026-12-02','PX-0062',1,'0007','Cái','XUAT',3.002],
 ['2026-12-02','PX-0062',2,'0008','Cái','XUAT',1]])
assert Decimal('10.125')+Decimal('2.375')-Decimal('3.002')==Decimal('9.498')
assert 10+2==12 and 100+1==101 and 10+1==11

class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=base))
Thread(target=srv.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
  p.goto(f'http://127.0.0.1:{srv.server_port}/inventory.html')
  f=lambda n:p.locator('#inv-'+n)
  def inputs(a,m):
   f('opening').set_input_files(a);f('moves').set_input_files(m)
  def export(amount,status):
   expect(f('save')).to_be_enabled()
   with p.expect_download() as d:f('save').click()
   w=load_workbook(io.BytesIO(d.value.path().read_bytes()),data_only=True)
   assert w.sheetnames==['NhapXuatTon','DongDaTinh','CanRa','PhamVi']
   s=w['NhapXuatTon'];assert s['A2'].value=='0007' and s['A2'].data_type=='s'
   assert s['F2'].value==amount and s['F2'].data_type=='n', (s['F2'].value,s['F2'].data_type,list(w['CanRa'].values))
   assert s['F2'].border.bottom.style=='thin' and s['I2'].value==status
   return w
  inputs(nov,mnov)
  f('period').fill('2026-11') # Choosing files before setting first month stays supported.
  f('run').click();export(12,'Chưa có kiểm kê')
  print('november',12,'framed workbook')
  f('period').fill('2026-12')
  if fixed:
   expect(f('status')).to_contain_text('Đã đổi kỳ. Chọn lại tệp tồn đầu')
   expect(f('opening-name')).to_have_text('Chưa chọn tệp.')
   expect(f('moves-name')).to_have_text('Chưa chọn tệp.')
  f('moves').set_input_files(mdec);f('run').click()
  if fixed:
   expect(f('status')).to_contain_text('Chọn đủ tệp tồn đầu và nhập xuất')
   expect(f('save')).to_be_disabled()
   print('stale', 'blocked, missing opening after period change')
  else:
   w=export(11,'Chưa có kiểm kê')
   assert w['PhamVi']['B1'].value=='2026-12' and w['CanRa'].max_row==1
   print('stale', 'was exported December 11 units while supplied true December opening gives 101')
  f('opening').set_input_files(dec);f('run').click();export(101,'Khớp')
  print('december',101,'new inputs')
  inputs(fold,fldm)
  f('run').click();w=export(9.498,'Khớp')
  s=w['NhapXuatTon']
  assert s['F3'].value==0 and s['G3'].value==0 and s['I3'].value=='Khớp'
  assert s['F4'].value==1 and s['G4'].value is None and s['I4'].value=='Chưa có kiểm kê'
  print('fractional',9.498,'and explicit zero vs never counted')
  b.close()
finally:
 srv.shutdown();tmp.cleanup()
