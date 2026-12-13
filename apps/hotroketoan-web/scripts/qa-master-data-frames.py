from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
import xml.etree.ElementTree as ET
import sys, os
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent;ROOT=HERE.parent
NS={'x':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass

def put(buf,rows,fmt=None):
    b=load_workbook(BytesIO(buf));s=b.active
    for i,row in enumerate(rows,2):
        for j,v in enumerate(row,1):s.cell(i,j).value=v
    if fmt:s[fmt[0]].number_format=fmt[1]
    f=BytesIO();b.save(f);return f.getvalue()

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=sys.argv[1]))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--single-process','--disable-gpu'])
        p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
        url=f'http://127.0.0.1:{server.server_port}/master-data.html'
        data=[('HANG','Bút','cây',None,'0007'),('HANG','Sổ','quyển',None,'7'),
              ('PHAP_NHAN','Đơn vị giả A',None,'0000000001',None),
              ('HANG','Mực','lọ',None,'0007'),('HANG','Giấy','ram',None,None)]
        allowed=[('HANG','Bút','cây',None,'0007'),('HANG','Sổ','quyển',None,'7'),
                 ('PHAP_NHAN','Đơn vị giả A',None,'0000000001','0100'),
                 ('HANG','Dòng lỗi','bộ',None,None)]
        def dl(id):
            with p.expect_download() as d:p.locator(id).click()
            return d.value.path().read_bytes()
        def templates():
            return [dl('#master-template'),dl('#master-catalog-template')]
        def run(a,b,status='5 dòng'):
            for id,buf in [('#master-input',a),('#master-approved',b)]:
                p.locator(id).set_input_files({'name':id[1:]+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf})
            expect(p.locator('#master-export')).to_be_disabled()
            p.locator('#master-run').click()
            expect(p.locator('#master-status')).to_contain_text(status)
        p.goto(url)
        old=templates()
        for buf in old:
            s=load_workbook(BytesIO(buf)).active
            assert s.max_row==1 and s['A1'].border.bottom.style is None
        run(put(old[0],data),put(old[1],allowed))
        base=load_workbook(BytesIO(dl('#master-export'))).active
        assert base.freeze_panes is None and base['A1'].fill.patternType is None
        print('BASE: 2 header-only templates, one unframed native audit output.')
        for name in ('master-data.html','master-data-ui.js','master-data-frame.js'):
            p.route('**/'+name+'*',lambda route,_request,n=name:route.fulfill(path=Path(sys.argv[2])/n))
        p.goto(url)
        ts=templates()
        for buf,name in zip(ts,['DauVao','DanhMuc']):
            s=load_workbook(BytesIO(buf)).active
            assert s.title==name and [c.value for c in s[1]]==['loai','ten','don_vi','mst','ma']
            assert s.max_row==25 and s.max_column==5 and s.freeze_panes=='A2'
            assert s['A1'].font.bold and s['D2'].number_format=='@' and s['E25'].number_format=='@'
            assert all(c.value is None and c.border.bottom.style=='thin' for row in s.iter_rows(min_row=2) for c in row)
            with ZipFile(BytesIO(buf)) as z:
                rows=ET.fromstring(z.read('xl/worksheets/sheet1.xml')).findall('./x:sheetData/x:row',NS)[1:]
                assert len(rows)==24 and all(len(r)==5 and all(len(c)==0 for c in r) for r in rows)
        run(put(ts[0],data),put(ts[1],allowed))
        final=load_workbook(BytesIO(dl('#master-export'))).active
        assert list(final.values)==list(base.values)
        assert final.title=='SoatXet' and final.freeze_panes=='A2' and final.auto_filter.ref=='A1:I7'
        assert final['A1'].font.bold and final['G2'].border.bottom.style=='thin'
        assert [final[f'G{i}'].value for i in (2,3,4)]==['0007','7','0100']
        assert final['F4'].value=='0000000001'
        assert all(final[addr].data_type=='s' for addr in ('G2','G3','F4','G4')) and final['B2'].data_type=='n'
        assert [final[f'H{i}'].value for i in range(2,8)]==['Mã đã duyệt']*3+['Cần rà','Mã đề xuất','Cần rà']
        bad=data[:];bad[0]=('HANG','Bút','cây',None,7)
        run(put(ts[0],bad,('E2','0000')),put(ts[1],allowed),'E2 (ma)')
        expect(p.locator('#master-export')).to_be_disabled()
        bad_catalog=allowed[:];bad_catalog[2]=('PHAP_NHAN','Đơn vị giả A',None,1,'0100')
        run(put(ts[0],data),put(ts[1],bad_catalog,('D4','0000000000')),'D4 (mst)')
        expect(p.locator('#master-export')).to_be_disabled()
        print('2 exact blank frames, roundtrip audit same values/types: codes 0007/7/0100 and MST 0000000001 preserved; conflict & missing approved row retained; padded numeric E2/D4 held without export.')
        browser.close()
    server.shutdown()
if __name__=='__main__':main()
