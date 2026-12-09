"""Browser replay with two independently made synthetic Excel workbooks."""
from pathlib import Path
import os
import sys
from tempfile import TemporaryDirectory
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect


def source(path, header, rows):
    book = Workbook()
    book.active.append(header.split())
    for row in rows:
        book.active.append(row)
    book.save(path)


with TemporaryDirectory() as tmp, sync_playwright() as pw:
    root = Path(tmp)
    files = [root / name for name in ('assets.xlsx', 'ledger.xlsx', 'mismatch.xlsx', 'formula.xlsx')]
    base = ('DV-THU', '2026-03')
    ah = 'don_vi ky ma_ts thang_bat_dau so_thang co_so_khau_hao'
    lh = 'don_vi ky ma_ts luy_ke_dau phat_sinh luy_ke_cuoi'
    schedule = [(*base, 'TS-0001', '2026-02', 3, 100), (*base, 'TS-0002', '2026-02', 3, 100)]
    balances = [(*base, 'TS-0001', 33, 33, 66), (*base, 'TS-0002', 33, 33, 66)]
    source(files[0], ah, schedule)
    source(files[1], lh, balances)
    source(files[2], lh, [(*base, 'TS-0001', 33, 34, 67), (*base, 'TS-0002', 33, 32, 65)])
    source(files[3], lh, [(*base, 'TS-0001', 33, '=33', 66), balances[1]])
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
                                 args=['--no-sandbox', '--single-process', '--disable-gpu'])
    origin = sys.argv[1].rstrip('/')
    page = browser.new_page(viewport={'width': 390, 'height': 844}, accept_downloads=True)
    outside, errors = [], []
    page.on('request', lambda r: outside.append(r.url) if not r.url.startswith(origin + '/') else None)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(origin + '/depreciation.html')
    node = lambda x: page.locator('#dep-' + x)
    assert page.evaluate('document.documentElement.scrollWidth') == 390
    node('sample').click()
    expect(node('status')).to_contain_text('Dữ liệu giả')

    def download(name):
        with page.expect_download() as download_info:
            node('save').click()
        result_path = root / ('download-' + name + '.xlsx')
        download_info.value.save_as(str(result_path))
        return load_workbook(result_path, read_only=True)

    with_demo = download('demo')
    assert with_demo['PhamVi']['A1'].value == 'Dữ liệu giả lập'
    node('company').fill('DV-THU')
    node('month').fill('2026-03')
    node('assets').set_input_files(files[0])
    node('ledger').set_input_files(files[1])
    expect(node('save')).to_be_disabled()
    node('run').click()
    expect(node('status')).to_contain_text('Xác nhận')
    node('confirm').check()
    node('run').click()
    expect(node('status')).to_contain_text('0 mã chênh')
    wb = download('matched')
    assert wb.sheetnames == ['DoiChieu', 'PhamVi']
    d = list(wb['DoiChieu'].values)
    assert d[1][:9] == ('TS-0001', 2, 2, 33, 33, 33, 33, 66, 66)
    assert d[3][3:9] == (66, 66, 66, 66, 132, 132)
    node('ledger').set_input_files(files[2])
    expect(node('confirm')).not_to_be_checked()
    expect(node('save')).to_be_disabled()
    node('confirm').check()
    node('run').click()
    expect(node('status')).to_contain_text('2 mã chênh')
    mismatch = list(download('mismatch')['DoiChieu'].values)
    assert mismatch[1][10:12] == (1, 1) and mismatch[2][10:12] == (-1, -1)
    assert mismatch[3][9:13] == (0, 0, 0, 'Có chênh')
    node('month').fill('2026-04')
    expect(node('confirm')).not_to_be_checked()
    node('confirm').check()
    node('run').click()
    expect(node('out')).to_contain_text('Sai đơn vị hoặc kỳ')
    expect(node('save')).to_be_disabled()
    node('month').fill('2026-03')
    node('ledger').set_input_files(files[3])
    node('confirm').check()
    node('run').click()
    expect(node('status')).to_contain_text('ô công thức')
    expect(node('save')).to_be_disabled()
    assert not errors and not outside, (errors, outside)
    print('3 downloads reopened; scope, invalidation, formula, netting and mobile viewport checked')
