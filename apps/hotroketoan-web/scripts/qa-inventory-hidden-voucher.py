import io, sys, threading
from tempfile import TemporaryDirectory
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parent
base=Path(sys.argv[1]).resolve()
chrome=Path(sys.argv[2]).resolve()
old="--before" in sys.argv
tmp=TemporaryDirectory(prefix="inventory-key-proof-")

def xlsx(name, rows):
    w=Workbook()
    for r in rows:w.active.append(r)
    path=Path(tmp.name)/(name+'.xlsx'); w.save(path)
    assert list(load_workbook(path).active.values)==[tuple(r) for r in rows]
    return path

opening=xlsx('TonDau',[['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu'],['0007','Cái',10,14],['0008','Cái',15,16]])
header=['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong']
line1=['2026-09-03','PN-0007',1,'0007','Cái','NHAP',4]
unrelated=['2026-09-03','PN-0008',1,'0008','Cái','NHAP',1]
shadow=['2026-09-03','PN-00\u200B07',1,'0007','Cái','NHAP',4]
distinct=['2026-09-03','PN-0007',2,'0007','Cái','NHAP',2]
controls=[(xlsx('One', [header,line1,unrelated]),14,False),(xlsx('TwoLegs',[header,line1,distinct,unrelated]),16,False),
          (xlsx('Shadow',[header,line1,shadow,unrelated]),18,True),(xlsx('ShadowReverse',[header,shadow,line1,unrelated]),18,True)]

class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=base))
threading.Thread(target=srv.serve_forever,daemon=True).start()

try:
 with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    page.goto(f'http://127.0.0.1:{srv.server_port}/inventory.html')
    f=lambda n:page.locator('#inv-'+n)
    f('period').fill('2026-09')
    f('opening').set_input_files(opening)
    for source,count,marked in controls:
      f('moves').set_input_files(source)
      f('run').click()
      expect(f('save')).to_be_enabled()
      with page.expect_download() as d:f('save').click()
      wb=load_workbook(io.BytesIO(Path(d.value.path()).read_bytes()),data_only=True)
      summary=wb['NhapXuatTon']; audit=wb['DongDaTinh']; errs=wb['CanRa']
      assert summary['A2'].value=='0007' and summary['A2'].data_type=='s'
      assert summary['F3'].value==16 and summary['F3'].data_type=='n'
      if marked and not old:
       assert summary['F2'].value is None and summary['I2'].value=='Giữ để rà'
       assert 'Số chứng từ có ký tự ẩn' in errs['D2'].value
       assert errs['B2'].value==(2 if source.stem=='ShadowReverse' else 3)
       assert audit.max_row==2 and audit['E2'].value=='0008'
      else:
       assert summary['F2'].data_type=='n' and summary['F2'].value==count
       assert errs['D2'].value is None
       assert audit.max_row==(3 if source.stem=='One' else 4)
      print(source.stem, f('status').inner_text(), '0007:',summary['F2'].value,summary['I2'].value, '0008:',summary['F3'].value,'error:', errs['B2'].value,errs['D2'].value)
    browser.close()
finally:
 srv.shutdown()
 tmp.cleanup()
