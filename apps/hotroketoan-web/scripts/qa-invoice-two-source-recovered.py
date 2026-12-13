"""Local Chromium/XLSX fixture for restored two-source invoice review."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright

dist, chrome = (Path(s).resolve() for s in argv[1:3])
mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
server = ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=dist))
Thread(target=server.serve_forever,daemon=True).start()
root=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=b.new_page(viewport={'width':390,'height':840},accept_downloads=True)
        out=[]; errors=[]
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(root+'/') else (out.append(r.request.url),r.abort()))
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(root+'/invoice.html')
        field=lambda k:page.locator('#inv-two-'+k)
        assert field('demo').count()==0 and page.locator('#inv-sample').count()==0
        with page.expect_download() as d:field('template').click()
        assert d.value.suggested_filename=='Mau-doi-chieu-hoa-don-trong.xlsx'
        template=d.value.path().read_bytes()
        blank=load_workbook(BytesIO(template))
        s=blank['HoaDon']; assert s.freeze_panes=='A2' and s.max_row==25 and s.max_column==9
        assert s['B2'].number_format=='@' and s['B25'].border.left.style=='thin'
        assert not any(c.value is not None for row in s.iter_rows(min_row=2) for c in row)
        def xlsx(name, code, number_fmt=None, currency='VND', numeric_id=False):
            sample=load_workbook(BytesIO(template)); sh=sample['HoaDon']
            for row,number in ((2,code),(3,'0002')):
                for col,value in enumerate(['2026-07-02',1 if row==2 and numeric_id else number,'TESTA','0000000001',6500,0,6500,'0000000002',currency if row==2 else 'VND'],1):
                    sh.cell(row,col).value=value
                for cell in ('E','F','G'): sh[f'{cell}{row}'].number_format='General'
            if number_fmt:sh['E2'].number_format=number_fmt
            memory=BytesIO();sample.save(memory)
            return {'name':name+'.xlsx','mimeType':mime,'buffer':memory.getvalue()}
        field('period').fill('2026-07');field('buyer').fill('0000000002')
        def run(left,right,result,hold):
            for key,upload in [('left',left),('right',right)]:field(key).set_input_files(upload)
            field('confirm').check()
            field('run').click()
            expect(field('status')).to_contain_text('Khớp dữ liệu hai nguồn: '+str(result))
            expect(field('status')).to_contain_text('Cần rà; không đủ căn cứ ghép: '+str(hold))
            with page.expect_download() as d:field('save').click()
            return load_workbook(BytesIO(d.value.path().read_bytes()))
        clean=run(xlsx('source','0001'),xlsx('ledger','1'),2,0)
        assert clean['Tong hop']['B4'].value==2 and clean['Tong hop']['B4'].data_type=='n'
        for tab in ('Ket qua','Dong nguon'):
            sh=clean[tab];assert sh.freeze_panes=='A2' and sh.auto_filter.ref and sh['A2'].border.bottom.style=='thin'
        s=clean['Dong nguon']
        assert (s['I2'].value,s['I2'].data_type,s['I3'].value,s['F2'].value)==('0001','s','1','0000000001')
        for fmt in ('"$"0','0%','#,##0,'):
            review=run(xlsx('source','0001',fmt),xlsx('ledger','1'),1,2)
            reasons=' '.join(str(c.value) for c in review['Ket qua']['B'][1:])
            assert 'HoaDon!E2 (tien_hang)' in reasons
            assert review['Dong nguon']['J2'].value=='6500' and review['Dong nguon']['J2'].data_type=='s'
        foreign=run(xlsx('source','0001',currency='USD'),xlsx('ledger','1'),1,1)
        assert 'USD' in ' '.join(str(c.value) for c in foreign['Ket qua']['B'][1:])
        field('period').fill('2026-08'); expect(field('save')).to_be_disabled()
        field('period').fill('2026-07');field('left').set_input_files(xlsx('source','0001',numeric_id=True))
        field('confirm').check();field('run').click()
        expect(field('status')).to_contain_text('Cột so dòng 2 phải lưu')
        expect(field('save')).to_be_disabled()
        assert not errors and not out,(errors,out)
        b.close()
finally:
    server.shutdown()
print('Chromium 390px real XLSX template/reimport: two exact matches; boxed/two typed IDs; explicit USD, USD/percent/scaled formats held; edited context clears output; no outbound.')
