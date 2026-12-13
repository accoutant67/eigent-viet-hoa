"""Synthetic XLSX + local Chromium case for serials in inventory voucher line IDs."""
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

stage, chrome = map(Path, argv[1:3])
mode = argv[3] if len(argv)>3 else "fixed"

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def work(rows, style=None):
    w=Workbook()
    for r in rows: w.active.append(r)
    if style:w.active['C4'].number_format=style
    f=BytesIO();w.save(f)
    return f.getvalue()

opening=work([['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu'],['0001','kg',12,13.5]])
header=['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong']
receipt=['2026-11-01','N001',1,'0001','kg','NHAP',5]
movement=[receipt,['2026-11-05','X001',1,'0001','kg','XUAT',3.5]]
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
try:
  with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':844})
    outside=[];faults=[]
    page.on('request',lambda req:outside.append(req.url) if not req.url.startswith(origin+'/') else None)
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.goto(origin+'/inventory.html')
    f=lambda x:page.locator('#inv-'+x)
    assert f('sample').count()==0
    for button,expected in [('opening-sample',('ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu')),
                            ('moves-sample',tuple(header))]:
      with page.expect_download() as d:f(button).click()
      with closing(load_workbook(BytesIO(d.value.path().read_bytes()),read_only=True)) as w:
        assert list(w.active.values)==[expected]
    def ready(name,payload):
      f('opening').set_input_files(dict(name=name+'-opening.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=opening))
      f('moves').set_input_files(dict(name=name+'-moves.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=payload))
      f('period').fill('2026-11');f('run').click()
    def pulled():
      expect(f('save')).to_be_enabled()
      with page.expect_download() as d:f('save').click()
      return load_workbook(BytesIO(d.value.path().read_bytes()),read_only=True,data_only=True)
    ready('clean',work([header,*movement]))
    with closing(pulled()) as w:
      s=w['NhapXuatTon']
      assert (s['A2'].value,s['D2'].value,s['E2'].value,s['F2'].value,s['I2'].value)==('0001',5,3.5,13.5,'Khớp')
    fake=[*receipt[:2],45000,*receipt[3:]]
    for idx,style in enumerate(('yyyy-mm-dd','[h]:mm','0%')):
      ready('styled-'+str(idx),work([header,*movement,fake],style))
      if mode=='baseline':
        with closing(pulled()) as w:
          s=w['NhapXuatTon']
          assert (s['D2'].value,s['F2'].value)==(10,18.5)
          assert w['DongDaTinh']['D3'].value=='45000'
          print(style,'trùng bị đếm hai lần, tồn 18.5 kg')
      else:
        expect(f('status')).to_contain_text('C4')
        expect(f('status')).to_contain_text('số dòng chứng từ')
        expect(f('save')).to_be_disabled()
        expect(f('output')).to_be_empty()
    ready('duplicate',work([header,*movement,[*receipt[:2],'0001',*receipt[3:]]]))
    with closing(pulled()) as w:
      assert w['NhapXuatTon']['F2'].value is None
      assert 'Giữ để rà'==w['NhapXuatTon']['I2'].value
      assert 'Trùng' in w['CanRa']['D2'].value
    ready('repaired',work([header,*movement]))
    with closing(pulled()) as w: assert w['NhapXuatTon']['F2'].value==13.5
    assert not outside and not faults,(outside,faults)
    browser.close()
    print('6 ca nhập, 2 lượt tải mẫu tiêu đề, 0 yêu cầu ra ngoài.')
finally:
  srv.shutdown()
