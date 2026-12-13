"""Native browser upload, download and independent Excel readback."""
import argparse
from io import BytesIO
import os

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

HEAD = ['ma_nv','ky_luong','luong_co_ban','phu_cap','bao_hiem','thue_khau_tru','khau_tru_khac','thuc_nhan_khai_bao']
BASE = [
    ('001','2026-11',10000000,0,800000,200000,0,9000000),
    ('002','2026-11',4500000,0,400000,100000,0,4000000),
]
TOTAL = ('TỔNG CỘNG','2026-11',14500000,0,1200000,300000,0,13000000)


def replay(page, url, live):
    page.goto(url.rstrip('/') + '/payroll.html')
    locator = lambda name: page.locator('#payroll-' + name)
    locator('period').fill('2026-11')

    def check(data, matched, invalid, expected_total, rejected=None):
        workbook = Workbook()
        workbook.active.title = 'BangLuong'
        workbook.active.append(HEAD)
        for row in data:
            workbook.active.append(row)
        buf = BytesIO()
        workbook.save(buf)
        locator('file').set_input_files({'name':'gia-lap.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf.getvalue()})
        expect(locator('save')).to_be_disabled()
        locator('confirm').check()
        locator('run').click()
        expect(locator('status')).to_contain_text(f'{matched} khớp · 0 lệch · {invalid} không tính')
        if invalid:
            expect(locator('result')).to_contain_text('Dòng Excel 4:')
            expect(locator('result')).to_contain_text('Tổng chỉ gồm dòng có thể tính')
        with page.expect_download() as artifact:
            locator('save').click()
        wb = load_workbook(BytesIO(artifact.value.path().read_bytes()), data_only=True)
        records = list(wb['DoiChieu'].values)
        assert int(records[-1][12]) == expected_total
        if not live:
            assert wb['DoiChieu'].cell(len(records), 13).data_type == 'n'
        assert records[1][1:2] == ('001',) and records[2][1:2] == ('002',)
        if rejected is not None:
            assert records[3][:4] == (4, rejected, '2026-11', 'Không tính')
            assert records[3][12] is None and 'Nhãn giống dòng tổng' in records[3][-1]
        print(('public' if live else 'candidate'),data[-1][0],matched,invalid,expected_total)
        wb.close()

    check(BASE,2,0,13_000_000)
    if live:
        check([*BASE,TOTAL],3,0,26_000_000)
    else:
        for label in ('TỔNG CỘNG','to\u0302\u0309ng\u00a0cộng:', 'GRAND TOTAL'):
            check([*BASE,(label,*TOTAL[1:])],2,1,13_000_000,rejected=label)
        check([*BASE,('NV-TONG',*TOTAL[1:])],3,0,26_000_000)
        check(BASE,2,0,13_000_000)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('candidate')
    parser.add_argument('--prior')
    args = parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
        page = browser.new_page(accept_downloads=True, viewport={'width':390,'height':820})
        if args.prior:
            replay(page,args.prior,True)
        replay(page,args.candidate,False)
        browser.close()
