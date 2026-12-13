"""Local Chromium test of native Excel type guards. Test data is generated in memory."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

head=['ma_nv','ky_luong','luong_co_ban','phu_cap','bao_hiem','thue_khau_tru','khau_tru_khac','thuc_nhan_khai_bao']
def fixture(case):
    w=Workbook();s=w.active;s.title='BangLuong'
    s.append(head)
    # Only the accidental styling of the salary is different in the first case.
    s.append(['0001','2026-11',45000,0,0,0,0,45000])
    if case=='date': s['C2'].number_format='dd/mm/yyyy'
    if case=='other': s['E2'].value=1;s['E2'].number_format='hh:mm';s['H2'].value=44999
    if case=='masked':s['A2'].value=1;s['A2'].number_format='0000'
    if case=='number':s['A2'].value=1
    if case=='blank':s['D2'].value=None
    if case=='size':s['C2'].value='9007199254740993';s['H2'].value='9007199254740993'
    x=BytesIO();w.save(x);return {'name':case+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':x.getvalue()}

def lane(browser,stage,old):
    srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage))
    Thread(target=srv.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{srv.server_port}/'
    p=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    errors=[];foreign=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:foreign.append(r.url) if not r.url.startswith(url) else None)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url) else r.abort())
    try:
      p.goto(url+'payroll.html')
      f=lambda n:p.locator('#payroll-'+n)
      assert f('demo').count()==0
      def case(key,note,allowed):
        f('period').fill('2026-11');f('file').set_input_files(fixture(key));f('confirm').check();f('run').click()
        expect(f('status')).to_contain_text(note)
        if not allowed:
          expect(f('save')).to_be_disabled();return
        with p.expect_download() as download:f('save').click()
        w=load_workbook(BytesIO(Path(download.value.path()).read_bytes()),read_only=True)
        ws=w['DoiChieu'];data=[ws[a].value for a in ['B2','D2','M2','N2']]
        assert ws['B2'].data_type=='s'
        w.close();return data
      if old:
        assert case('date','1 khớp',True)==['0001','Khớp',45000,0]
        assert case('masked','1 khớp',True)==['1','Khớp',45000,0]
        print('OLD: Excel date counted as salary; formatted worker code 0001 exported as 1.')
      else:
        case('date','Ô C2 (luong_co_ban) đang là ngày/giờ',False)
        case('other','Ô E2 (bao_hiem) đang là ngày/giờ',False)
        case('masked','dòng Excel 2 không lưu dạng Văn bản',False)
        case('number','dòng Excel 2 không lưu dạng Văn bản',False)
        assert case('normal','1 khớp',True)==['0001','Khớp',45000,0]
        assert case('blank','1 không tính',True)==['0001','Không tính',None,None]
        assert case('size','1 khớp',True)==['0001','Khớp','9007199254740993',0]
        assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
        print('NEW: 7 scenarios, real Excel reopened, no outgoing traffic or JS errors.')
      assert not errors and not foreign,(errors,foreign)
    finally:
      p.close();srv.shutdown();srv.server_close()

if __name__=='__main__':
    with sync_playwright() as pw:
      for i,p in enumerate(argv[2:]):
        b=pw.chromium.launch(executable_path=str(Path(argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        lane(b,str(Path(p).resolve()),len(argv)>3 and i==0)
        b.close()
