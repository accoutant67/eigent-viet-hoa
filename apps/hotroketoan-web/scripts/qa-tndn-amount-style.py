"""Browser and real Excel round trip: a date/time serial is not a verified VND amount."""
from io import BytesIO
from pathlib import Path
import os
import sys
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

origin,mode=sys.argv[1:3]
header=['tham_chieu_chung_tu','ngay','ma_ban_ghi','so_tien','nhom']
base=[
 ['SO-DT','2026-01-01','0001',100000000,'doanh_thu'],
 ['SO-CP','2026-01-02','0002',60000000,'chi_phi'],
 ['DC-T','2026-02-01','0003',45000,'dieu_chinh_tang_da_xac_minh'],
 ['DC-G','2026-02-02','0004',0,'dieu_chinh_giam_da_xac_minh'],
 ['LO','2026-02-03','0005',10000000,'lo_duoc_chuyen_da_xac_minh'],
 ['BIEN-LAI','2026-02-04','0006',1200000,'tam_nop_da_xac_minh'],
]
def file(fmt):
    wb=Workbook();s=wb.active
    s.append(['Dữ liệu giả lập']);s.append(['VND giả lập']);s.append(header)
    for row in base:s.append(row)
    s['D6'].number_format=fmt
    f=BytesIO();wb.save(f);return f.getvalue()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':820},accept_downloads=True)
    page.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/tndn.html')
    ui=lambda k: page.locator('#tndn-'+k)
    ui('year').fill('2026')
    def download(key):
        with page.expect_download() as d:ui(key).click()
        path=Path(d.value.path())
        assert d.value.suggested_filename.endswith('.xlsx')
        return list(load_workbook(BytesIO(path.read_bytes()),data_only=True)['KetQua'].values)
    def test(fmt):
        ui('file').set_input_files({'name':'GIA-LAP-TNDN.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':file(fmt)})
        expect(ui('summary')).to_be_disabled()
        ui('verify').check();ui('run').click()
        expect(ui('summary')).to_be_enabled()
        return {r[0]:r[1] for r in download('summary') if r[0]}
    before='Kết quả kế toán từ nguồn đã rà'
    adjustment='Chênh lệch sau điều chỉnh đã xác minh'
    loss='Chênh lệch tham khảo sau lỗ đã xác minh'
    for fmt in ['#,##0','yyyy-mm-dd','[h]:mm:ss','General']:
        values=test(fmt)
        assert values[before]==40000000
        if mode=='after' and fmt in ['yyyy-mm-dd','[h]:mm:ss']:
            expect(ui('review-rows')).to_contain_text('Ô D6')
            assert values[adjustment] is None and values[loss] is None, values
            trace=download('trace')
            found=[r for r in trace[1:] if r[1]==6]
            assert len(found)==1 and 'D6' in found[0][-1] and found[0][-2]=='TEP',found
        else:
            assert values[adjustment]==40045000 and values[loss]==30045000, values
        print(mode,fmt,values[before],values[adjustment],values[loss])
    assert not errors,errors
    browser.close()
