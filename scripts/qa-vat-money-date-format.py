"""Local Chromium: reject dates/durations pasted into monetary cells."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from xml.etree import ElementTree as ET
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect
stage,chrome=map(Path,argv[1:3]); old='--before' in argv
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{srv.server_port}'
def put(locator,w):
    data=BytesIO();w.save(data)
    locator.set_input_files(dict(name='bang-ke-thu.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=data.getvalue()))
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--single-process','--no-sandbox','--disable-gpu'])
        pg=b.new_page(viewport={'width':390,'height':844},accept_downloads=True)
        pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
        pg.goto(origin+'/vat.html')
        f=lambda x:pg.locator('#vat-'+x)
        payer='0000000020'
        f('period').fill('2025-03');f('ver').select_option('TT80');f('mst').fill(payer)
        w=Workbook();s=w.active;s.title='Nguon'
        s.append(['ngay','so','ky_hieu','mst_ban','mst_mua','trang_thai','tien_hang','tien_thue','tong','ct_hang','ct_thue'])
        s.append(['2025-03-05','0007','QA',payer,'0000000030','NORMAL',1000,100,1100,'32','33'])
        def run_review():
            put(f('file'),w);f('opening').fill('1');f('deduct').fill('0');f('scope').check();f('run').click()
        for addr,style in [('G2','mm-dd-yy'),('H2','dd/mm/yyyy'),('I2','[h]:mm:ss')]:
            s[addr].number_format=style;run_review()
            if old:
                expect(f('status')).to_contain_text('Đã điền bảng kê')
                print('RED source',addr,style)
            else:
                expect(f('status')).to_contain_text('Nguon!'+addr)
                expect(f('status')).to_contain_text('ngày/giờ')
                expect(f('export-xlsx')).to_be_disabled()
                print('GREEN source',addr,style)
            s[addr].number_format='General'
        s['A2']=__import__('datetime').date(2025,3,5)
        s['A2'].number_format='dd/mm/yyyy'
        s['G2'].number_format='0 "dmy"'
        run_review()
        expect(f('status')).to_contain_text('Đã điền bảng kê')
        f('approve').check()
        with pg.expect_download() as e:f('export-xlsx').click()
        raw=e.value.path().read_bytes()
        original=load_workbook(BytesIO(raw),data_only=True)
        pairs={c[0].value:c[2].value for c in list(original['ChiTieu'].iter_rows())[1:]}
        assert tuple(pairs[k] for k in ('22','25','32','33','35','36'))==(1,0,1000,100,100,100),pairs
        assert original['Bán ra']['B2'].value=='0007'
        received=[]
        pg.on('download',lambda e:received.append(e))
        def expect_output(period="2025-03"):
            with pg.expect_download() as event:f('convert').click()
            root=ET.fromstring(event.value.path().read_bytes())
            assert root.attrib['trangThai']=='DU_THAO_KHONG_NOP'
            ns={'g':'urn:skill-ke-toan:vat-review:v1'}
            assert root.find('g:Ky',ns).text.strip()==period
            assert root.find('.//g:ChiTieu[@ma="22"]',ns).text.strip()=='1'
            assert root.find('.//g:ChiTieu[@ma="35"]',ns).text.strip()=='100'
        for k,fmt in [('22','mm-dd-yy'),('25','hh:mm:ss'),('35','yyyy-mm-dd')]:
            clone=load_workbook(BytesIO(raw));c=next(r[2] for r in clone['ChiTieu'].iter_rows() if r[0].value==k)
            c.number_format=fmt;put(f('file-convert'),clone)
            if old:
                expect_output();print('RED: [',k,']',c.coordinate,fmt,'still exported')
            else:
                count=len(received);f('convert').click()
                expect(f('convert-status')).to_contain_text('ChiTieu!'+c.coordinate)
                expect(f('convert-status')).to_contain_text('ngày/giờ')
                assert len(received)==count
        if not old:
            for fmt in ('General','#,##0 "₫"','0" dmy"'):
                clone=load_workbook(BytesIO(raw))
                next(r[2] for r in clone['ChiTieu'].iter_rows() if r[0].value=='22').number_format=fmt
                put(f('file-convert'),clone);expect_output();print('GREEN: allowed',fmt)
            clone=load_workbook(BytesIO(raw))
            period=next(r[1] for r in clone['PhamVi'].iter_rows() if r[0].value=='Kỳ')
            period.value='2025-02';put(f('file-convert'),clone)
            count=len(received);f('convert').click()
            expect(f('convert-status')).to_contain_text('Ngày hóa đơn ngoài kỳ')
            assert len(received)==count
            period.value='2025-Q1';put(f('file-convert'),clone);expect_output('2025-Q1')
            print('GREEN: 3 invalid indicator date/time formats blocked; reopened valid outputs matched. Wrong month blocked; matching quarter round-trips.')
        b.close()
finally:srv.shutdown()
