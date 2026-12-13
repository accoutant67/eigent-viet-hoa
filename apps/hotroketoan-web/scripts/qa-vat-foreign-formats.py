"""Synthetic XLSX currency-style tests for VAT review and internal XML."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright,expect
from xml.etree import ElementTree as ET
stage,chrome=map(Path,argv[1:3]);old='--before' in argv
head=['ngay','so','ky_hieu','mst_ban','mst_mua','trang_thai','tien_hang','tien_thue','tong','ct_hang','ct_thue']
payer='0000000020'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
def save(w):
    b=BytesIO();w.save(b);return b.getvalue()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
        pg=b.new_page(accept_downloads=True,viewport={'width':390,'height':844})
        origin=f'http://127.0.0.1:{srv.server_port}'
        post=[];pg.on('request',lambda r:post.append(r.url) if r.method=='POST' else None)
        pg.goto(origin+'/vat.html')
        f=lambda x: pg.locator('#vat-'+x)
        f('period').fill('2025-03');f('ver').select_option('TT80');f('mst').fill(payer)
        def upload(field,w):
            f(field).set_input_files(dict(name='bang-ke-thu.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=save(w)))
        def book(ref='G2',style='General'):
            w=Workbook();w.active.title='Nguon';w.active.append(head)
            w.active.append(['2025-03-05','0007','QA',payer,'0000000030','NORMAL',1000,100,1100,'32','33'])
            w.active[ref].number_format=style
            return w
        def generate(ref,style,foreign):
            upload('file',book(ref,style));f('opening').fill('0');f('deduct').fill('0');f('scope').check();f('run').click()
            if foreign and not old:
                expect(f('status')).to_contain_text('Nguon!'+ref);expect(f('status')).to_contain_text('định dạng ngoại tệ')
                for k in ('approve','export-xlsx','export','export-template'):expect(f(k)).to_be_disabled()
                return
            expect(f('status')).to_contain_text('Đã điền bảng kê')
            f('approve').check()
            with pg.expect_download() as d:f('export-xlsx').click()
            w=load_workbook(BytesIO(d.value.path().read_bytes()))
            vals={str(row[0]):row[2] for row in list(w['ChiTieu'].values)[1:]}
            assert [vals.get(k) for k in ('32','33','34','35','36')]==[1000,100,1000,100,100]
            assert w['Bán ra']['B2'].value=='0007' and w['Bán ra']['G2'].data_type=='n'
            print(ref,style,'reopened',vals['33'],'baseline false VND' if foreign else 'correct VND')
            return w
        for ref,style in [('G2','"$"#,##0_);("$"#,##0)'),('H2','#,##0 "USD"'),('I2','[$€-407]#,##0')]:
            generate(ref,style,True)
        for style in ('General','#,##0 "₫"','[$VND-42A]#,##0','[$-42A]#,##0'):
            generate('H2',style,False)
        def convert(w,err=None):
            upload('file-convert',w)
            if err and not old:
                f('convert').click();expect(f('convert-status')).to_contain_text(err);expect(f('convert-status')).to_contain_text('ngoại tệ')
            else:
                with pg.expect_download() as dl:f('convert').click()
                root=ET.fromstring(dl.value.path().read_bytes())
                assert root.attrib['trangThai']=='DU_THAO_KHONG_NOP'
                n={'g':'urn:skill-ke-toan:vat-review:v1'}
                assert root.find('.//g:ChiTieu[@ma="35"]',n).text.strip()=='100'
        convert(generate('H2','General',False))
        x=generate('G2','General',False);x['Bán ra']['H2'].number_format='#,##0 "USD"';convert(x,'Bán ra!H2')
        x=generate('G2','General',False)
        row=next(c.row for c in x['ChiTieu']['A'] if c.value=='25')
        x['ChiTieu'].cell(row,3).number_format='[$€-407]#,##0';convert(x,'ChiTieu!C'+str(row))
        assert not post,post
        print('PASS: direct and internal-only conversion; built-in USD/code/EUR and normal VND controls.')
        b.close()
finally:srv.shutdown()
