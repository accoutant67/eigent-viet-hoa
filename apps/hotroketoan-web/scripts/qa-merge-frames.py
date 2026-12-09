from io import BytesIO
import os,sys
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

def native(sheet,rows):
    b=Workbook();s=b.active;s.title=sheet
    for r in rows:s.append(r)
    f=BytesIO();b.save(f);return f.getvalue()

def main():
    base=sys.argv[1]
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
        p=b.new_page(viewport={'width':390,'height':850},accept_downloads=True)
        p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') and r.request.method=='GET' else r.abort())
        url=base+'/merge.html'
        files=[('first.xlsx',native('A',[('ma','don_vi','so_tien'),('0007','Bắc',150000),('7','Nam',200000),('008','Bắc',900)])),
               ('second.xlsx',native('B',[('so_tien','ma','don_vi'),(50000,'0009','Nam'),(700,'008','Bắc')])),
               ('mismatch.xlsx',native('C',[('ma','don_vi','VND'),('037','Bắc',23000)]))]
        def run(src):
            p.locator('#mg-files').set_input_files([{'name':n,'mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf} for n,buf in src])
            expect(p.locator('#mg-save')).to_be_disabled()
            p.fill('#mg-amount','so_tien');p.fill('#mg-group','don_vi');p.fill('#mg-unique','ma')
            p.locator('#mg-run').click()
            expect(p.locator('#mg-status')).to_contain_text('Đã đối chiếu')
            with p.expect_download() as d:p.locator('#mg-save').click()
            return load_workbook(BytesIO(d.value.path().read_bytes()),data_only=False)
        p.goto(url)
        book=run(files)
        for s in book:
            assert s.freeze_panes=='A2' and s['A1'].font.bold and s['A1'].border.bottom.style=='thin'
            assert s['B2'].alignment.wrap_text
        assert book['DuLieu'].auto_filter.ref=='A1:F4'
        assert book['NgoaiLe'].auto_filter.ref=='A1:D4'
        assert not book['DoiChieu'].auto_filter.ref
        source=book['DuLieu']; errors=book['NgoaiLe']; control=book['DoiChieu']
        assert [source[f'D{i}'].value for i in (2,3,4)]==['0007','7','0009']
        assert all(source[f'D{i}'].data_type=='s' for i in (2,3,4))
        assert all(source[f'F{i}'].data_type=='s' for i in (2,3,4))
        assert sum('Trùng khóa' in r[3] for r in list(errors.values)[1:])==2
        assert any(r==( 'mismatch.xlsx','C','2','Cấu trúc cột không khớp') for r in list(errors.values)[1:])
        assert [control[f'{col}9'].value for col in 'ABC']==['Tổng','3','400000'] and control['C9'].font.bold
        p.goto(url)
        # Only the audited business columns exported in DuLieu map back to inputs.
        # A whole review workbook has reserved provenance and summary sections by design.
        reloaded=run([('reimport.xlsx',native('DuLieu',[r[3:] for r in source.values]))])
        assert [r[3:] for r in reloaded['DuLieu'].values]==[r[3:] for r in source.values]
        assert any(r[:3]==('Tổng','3','400000') for r in reloaded['DoiChieu'].values)
        print('Candidate typed output; 3 accepted 400000, 2 exact duplicate holds, 1 mismatched schema hold; business-column XLSX reimport 400000')
        assert reloaded['NgoaiLe']['A2'].value=='Không có dòng ngoại lệ trong các tệp đã đọc.'
        assert 'A2:D2' in reloaded['NgoaiLe'].merged_cells and reloaded['NgoaiLe'].auto_filter.ref is None
        b.close()
if __name__=='__main__':main()
