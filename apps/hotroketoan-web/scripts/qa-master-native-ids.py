"""Real synthetic OOXML readback: Excel visual padding is not ID provenance."""
from io import BytesIO
from pathlib import Path
import os,sys
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

origin,mode=sys.argv[1:3]
header=['loai','ten','don_vi','mst','ma']
def file(tax,code,style=None):
    w=Workbook();s=w.active;s.append(header);s.append(['PHAP_NHAN','Đối tượng giả','','',code]);s['D2']=tax
    if style:
        col, code=style
        s[col+'2'].number_format=code
    b=BytesIO();w.save(b);return b.getvalue()
def payload(name,data):
    return {'name':name+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':data}
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-gpu','--single-process'])
    page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':820})
    page.route('**/*',lambda q:q.continue_() if q.request.url.startswith(origin+'/') else q.abort())
    errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
    page.goto(origin+'/master-data.html')
    g=lambda k:page.locator('#master-'+k)
    def run(data,approved):
        g('input').set_input_files(payload('DAU-VAO-GIA',data));g('approved').set_input_files(payload('DANH-MUC-GIA',approved))
        expect(g('export')).to_be_disabled()
        g('run').click()
    def downloadable(expected_id,expected_code):
        expect(g('status')).to_contain_text('1 đã duyệt')
        with page.expect_download() as d:g('export').click()
        assert d.value.suggested_filename.endswith('.xlsx')
        book=load_workbook(BytesIO(Path(d.value.path()).read_bytes()))['SoatXet']
        assert (book['F2'].value,book['F2'].data_type)==(expected_id,'s')
        assert (book['G2'].value,book['G2'].data_type)==(expected_code,'s')
    ctrl=file('0000000001','')
    ctrl_approved=file('0000000001','00123')
    run(ctrl,ctrl_approved);downloadable('0000000001','00123')
    tax_text=file('1234567890','')
    numeric_id=file(1234567890,'00123',('D','0000000000000'))
    code_text=file('1234567890','123')
    cases=[
      (tax_text,numeric_id,'Danh mục đã duyệt','D2','00123'),
      (file(1234567890,'',('D','0000000000000')),file('1234567890','00123'),'Đầu vào','D2','00123'),
      (tax_text,file('1234567890',123,('E','00000')),'Danh mục đã duyệt','E2','123'),
      (file('1234567890',123,('E','00000')),code_text,'Đầu vào','E2','123'),
    ]
    for data,approved,source,cell,old in cases:
        run(data,approved)
        if mode=='before':downloadable('1234567890',old)
        else:
            expect(g('status')).to_contain_text(source+' · ô '+cell)
            expect(g('export')).to_be_disabled()
            expect(g('result').locator('table')).to_have_count(0)
        print(mode,source,cell,old if mode=='before' else 'blocked')
    run(ctrl,ctrl_approved);downloadable('0000000001','00123')
    assert not errs,errs
    browser.close()
