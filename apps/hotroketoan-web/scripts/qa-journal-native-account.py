from io import BytesIO
from pathlib import Path
import os
import sys
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect as pw_expect

def xlsx(rows, fmt=None):
    b=Workbook();s=b.active
    for row in rows:s.append(row)
    if fmt:s[fmt[0]].number_format=fmt[1]
    f=BytesIO();b.save(f)
    return f.getvalue()

LEG=['ngay','chung_tu','dong','tai_khoan','ben','so_tien']
POST=['ngay','chung_tu','dong','tai_khoan_no','tai_khoan_co','so_tien']
ACC=['tai_khoan','du_no_dau','du_co_dau']
def post(d,c=411):return [['2026-07-09','0007',1,d,c,45000]]
def legs(d,c=411):return [['2026-07-09','0007',1,d,'Nợ',45000],['2026-07-09','0007',2,c,'Có',45000]]

def run():
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=browser.new_page(viewport={'width':390,'height':850},accept_downloads=True)
        def test(journal,danhmuc,expect,cell=None):
            p.goto(sys.argv[1]+'/journal.html')
            p.fill('#jour-period','2026-07')
            for sel,body in [('#jour-posts',journal),('#jour-accounts',danhmuc)]:
                p.locator(sel).set_input_files({'name':sel[1:]+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':body})
            p.locator('#jour-run').click()
            pw_expect(p.locator("#jour-status")).to_contain_text(cell if cell else "Đã đối chiếu tổng")
            if cell:
                assert cell in p.locator('#jour-status').inner_text(),p.locator('#jour-status').inner_text()
                assert p.locator('#jour-export').is_disabled()
                print('held',cell)
            else:
                with p.expect_download() as d:p.locator('#jour-export').click()
                b=load_workbook(BytesIO(d.value.path().read_bytes()),data_only=True)
                s=b['Can doi']
                by={r[0]:r for r in s.values}
                assert by[expect][3]==45000 and by['TONG'][3:5]==(45000,45000),by
                assert s.cell(2,1).data_type=='s'
                print('download',expect,by[expect],by['TONG'])
        normal=xlsx([ACC,[111,0,0],['00111',0,0],[411,0,0]])
        masked_post=xlsx([POST,*post(111)],('D2','00000'))
        test(masked_post,normal,None,'D2 (tai_khoan_no)')
        test(xlsx([POST,*post(111,411)],('E2','00000')),normal,None,'E2 (tai_khoan_co)')
        test(xlsx([LEG,*legs(111)],('D2','00000')),normal,None,'D2 (tai_khoan)')
        test(xlsx([POST,*post(111)]),xlsx([ACC,[111,0,0],[411,0,0]],('A2','00000')),None,'A2 (tai_khoan)')
        test(xlsx([POST,*post('00111')]),normal,'00111')
        test(xlsx([POST,*post(111)],('D2','0')),normal,'111')
        test(xlsx([LEG,*legs(111)]),normal,'111')
        browser.close()
if __name__=='__main__':run()
