from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

header=['ngay','so','ky_hieu','mst_ban','tien_hang','tien_thue','tong','mst_mua','tien_te']
first=['2026-07-01','0001','C26TAA','0000000001',1000000,50000,1050000,'0000000002','VND']
second=['2026-07-02','0002','C26TAA','0000000001',200000,10000,210000,'0000000002','VND']
cases={
 'omitted':([first,header,second],True,[]),
 'gap':([['Bảng hóa đơn'],[],first,header,second],True,[]),
 'title':([['Bảng hóa đơn'],header,second],False,[210000]),
 'title-shifted':([[None,None,'Bảng hóa đơn'],header,second],False,[210000]),
 'restored':([header,first,second],False,[1050000,210000]),
}
root,chrome=map(lambda x:Path(x).resolve(),argv[1:3])
mode=argv[3] if len(argv)>3 else 'patched'
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
 page=b.new_page(accept_downloads=True,viewport={'width':390,'height':840})
 outbound=[]; errors=[]
 page.on('request',lambda q:outbound.append(q.url) if not q.url.startswith(origin+'/') else None)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
 page.goto(origin+'/invoice.html')
 for name,(rows,flag,amounts) in cases.items():
  if mode=='baseline' and name!='omitted':continue
  w=Workbook();ws=w.active;ws.title='HoaDon'
  for row in rows:ws.append(row)
  bio=BytesIO();w.save(bio)
  page.locator('#inv-file').set_input_files({'name':name+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':bio.getvalue()})
  page.locator('#inv-period').fill('2026-Q3')
  page.locator('#inv-run').click()
  page.locator('#inv-rows tr').first.wait_for()
  expected=(flag if mode!='baseline' else False)
  expect(page.locator('#inv-summary')).to_contain_text('1 mục cần rà' if expected else '0 mục cần rà')
  with page.expect_download() as event:page.locator('#inv-report').click()
  export=list(load_workbook(BytesIO(event.value.path().read_bytes()),data_only=True).active.values)[1:]
  if mode=='baseline':assert len(export)==1 and int(export[0][8])==210000
  elif flag:
   line=1 if name=='omitted' else 3
   assert len(export)==1 and export[0][8] is None and export[0][9]=='CAN_RA' and f'dòng {line} trước tiêu đề Excel' in export[0][11],export
  else:assert [int(r[8]) for r in export]==amounts,export
  print(name,[(e[8],e[9],e[11]) for e in export])
 assert not errors and not [u for u in outbound if not u.endswith('/api/skill-help')],(errors,outbound)
 b.close()
srv.shutdown()
