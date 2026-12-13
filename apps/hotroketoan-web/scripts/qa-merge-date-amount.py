from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

HERE=Path(__file__).resolve().parent
BASE,CANDIDATE,CHROME=map(lambda x:Path(x).resolve(),argv[1:4])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_):pass

def native(sheet,rows,fmt=None):
    b=Workbook();s=b.active;s.title=sheet
    for r in rows:s.append(r)
    if fmt:s[fmt[0]].number_format=fmt[1]
    f=BytesIO();b.save(f);return f.getvalue()

def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=BASE))
    Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=str(CHROME),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=b.new_page(viewport={'width':390,'height':850},accept_downloads=True)
        url=f'http://127.0.0.1:{server.server_port}/merge.html'

        h=('ma','don_vi','so_tien')
        def files(style,other=False):
            return [('a.xlsx',native('S',[h,('0007','Bắc',45000)],('B2' if other else 'C2',style))),
                    ('b.xlsx',native('S',[h,('0008','Nam',50000)]))]
        def run(src,amount='so_tien',partial=False):
            p.locator('#mg-files').set_input_files([{'name':n,'mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf} for n,buf in src])
            expect(p.locator('#mg-save')).to_be_disabled()
            p.fill('#mg-amount',amount);p.fill('#mg-group','');p.fill('#mg-unique','ma')
            p.locator('#mg-run').click()
            expect(p.locator('#mg-status')).to_contain_text('Đã đối chiếu')
            with p.expect_download() as d:p.locator('#mg-save').click()
            assert d.value.suggested_filename == ('GOP_BANG_SOAT_XET_CHUA_DU_TEP.xlsx' if partial else 'GOP_BANG_SOAT_XET.xlsx')
            return load_workbook(BytesIO(d.value.path().read_bytes()),data_only=False)
        def total(book):return next(r[2] for r in book['DoiChieu'].values if r[0]=='Tổng')
        p.goto(url)
        old=run(files("dd/mm/yyyy"))
        assert total(old)=='95000'
        print('BASE false VND95000 incl native date serial 45000')
        for name in ('merge.html','merge-ui.js'):
            p.route('**/'+name+'*',lambda route,_request,n=name:route.fulfill(path=CANDIDATE/n))
        p.goto(url)
        for label in ('dd/mm/yyyy','[hh]:mm','"USD "0'):
            book=run(files(label),partial=True)
            assert total(book)=='50000' and book['DoiChieu'].auto_filter.ref is None
            assert book['DuLieu']['D2'].value=='0008' and book['DuLieu'].freeze_panes=='A2'
            assert 'S!C2' in book['NgoaiLe']['D2'].value
            assert all(book[s][cell].border.bottom.style=='thin' for s,cell in [('DuLieu','D2'),('NgoaiLe','D2'),('DoiChieu','C2')])
            expect(p.locator('#mg-results')).to_contain_text('Tổng tạm tính')
        for label in ('General','[$VND-42A]#,##0','[$-42A]#,##0'):
            good=run(files(label))
            assert all(list(good[s].values)==list(old[s].values) for s in old.sheetnames)
        assert total(run(files('dd/mm/yyyy',other=True)))=='95000'
        assert total(run(files('dd/mm/yyyy'),amount=''))=='Không cộng'
        n,buf=files('dd/mm/yyyy')[0]
        p.locator('#mg-files').set_input_files([{'name':n,'mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf}])
        p.fill('#mg-amount','so_tien');p.locator('#mg-run').click()
        expect(p.locator('#mg-status')).to_contain_text('a.xlsx: S!C2')
        expect(p.locator('#mg-save')).to_be_disabled()
        print('Candidate date/time and existing FX exact C2 source held, framed good sibling export 50000 only; VND/locale/other column/no-sum unchanged.')
        b.close()
    server.shutdown()
if __name__=='__main__':main()
