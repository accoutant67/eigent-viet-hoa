import argparse, os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from xml.etree import ElementTree as ET
from zipfile import ZipFile
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*_): pass
def fixture():
 book=Workbook()
 s=book.active;s.title='Dữ liệu';s.append(['Mã','Thu tháng trước','Tổng','Có số 0','Dư âm','Lỗi Excel','Không có thẻ cache','Chuỗi số 0','Sai logic']);s.append(['0007',9,'=B2+2','=B2-B2','=-B2','=1/0','=B2+3','=TEXT(0,"0")','=B2=10'])
 s['D2'].number_format='#,##0';s['E2'].number_format='#,##0;(#,##0)'
 raw=BytesIO();book.save(raw);patched=BytesIO()
 with ZipFile(BytesIO(raw.getvalue())) as z,ZipFile(patched,'w',8) as zw:
  for f in z.namelist():
   data=z.read(f)
   if f=='xl/worksheets/sheet1.xml':
    data=data.replace(b'<f>B2-B2</f><v></v>',b'<f>B2-B2</f><v>0</v>').replace(b'<f>-B2</f><v></v>',b'<f>-B2</f><v>-9</v>').replace(b'r="F2"><f>1/0</f><v></v>',b'r="F2" t="e"><f>1/0</f><v>#DIV/0!</v>')
    data=data.replace(b'<f>B2+3</f><v></v>',b'<f>B2+3</f>').replace(b'r="H2"><f>TEXT(0,"0")</f><v></v>',b'r="H2" t="str"><f>TEXT(0,"0")</f><v>0</v>').replace(b'r="I2"><f>B2=10</f><v></v>',b'r="I2" t="b"><f>B2=10</f><v>0</v>')
   zw.writestr(f,data)
 data=patched.getvalue()
 values=load_workbook(BytesIO(data),data_only=True).active
 assert tuple(values[c].value for c in ['A2','B2','C2','D2','E2','F2','G2','H2','I2'])==('0007',9,None,0,-9,'#DIV/0!',None,'0',False)
 return data
def run(p,base,should_pass):
 p.goto(base+'/excel-xml.html')
 expect(p.get_by_text('Đây là XML dữ liệu, không phải tờ khai nhập vào HTKK.',exact=False)).to_be_visible()
 with p.expect_download() as d:p.locator('#convert-file').set_input_files({'name':'ca-doc-lap.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':fixture()})
 path=d.value.path(); data=path.read_bytes()
 ns={'x':'urn:skillketoan:excel-data:1'};doc=ET.fromstring(data); cells={i.attrib['ref']:i for i in doc.findall('.//x:cell',ns)}
 def val(ref,k='value'):return cells[ref].findtext('x:'+k,namespaces=ns)
 assert val('A2')=='0007' and val('B2')=='9'
 assert cells['D2'].attrib['cached']=='true' and val('D2')=='0'
 assert cells['E2'].attrib['cached']=='true' and val('E2')=='-9' and val('E2','display')=='(9)'
 assert cells['F2'].attrib['cached']=='true' and cells['F2'].attrib['type']=='error' and val('F2','display')=='#DIV/0!'
 assert val('C2','formula')=='B2+2' and val('G2','formula')=='B2+3'
 assert cells['H2'].attrib['cached']=='true' and cells['H2'].attrib['type']=='text' and val('H2')=='0'
 assert cells['I2'].attrib['cached']=='true' and cells['I2'].attrib['type']=='boolean' and val('I2')=='false'
 if should_pass:
  assert all(cells[ref].attrib['cached']=='false' and val(ref) is None for ref in ('C2','G2'))
  expect(p.locator('#convert-status')).to_contain_text('2 ô công thức chưa lưu kết quả')
  with p.expect_download() as d2:p.locator('#convert-download').click()
  assert d2.value.path().read_bytes()==data
  print(f'PASS: {base}: C2/G2 stay uncached without values; original zero, text zero, false, negative, error, ID and re-download preserved.')
 else:
  assert all(cells[ref].attrib['cached']=='true' and val(ref)=='0' for ref in ('C2','G2'))
  print(f'BASE REPRO: {base}: C2/G2 have no input cache, export fabricates cached=true and value 0.')
def serve(folder):
 h=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=folder));Thread(target=h.serve_forever,daemon=True).start();return f'http://127.0.0.1:{h.server_port}'
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--baseline');a.add_argument('--candidate',required=True);z=a.parse_args()
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=os.environ.get('SKILL_TEST_CHROMIUM',str(Path('bankqa-0300/chrome/chromium').resolve())),args=['--no-sandbox','--single-process','--disable-gpu'])
  p=b.new_page(viewport={'width':390,'height':850},accept_downloads=True)
  if z.baseline:run(p,serve(z.baseline),False)
  run(p,serve(z.candidate),True)
