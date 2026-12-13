"""Browser + workbook check for payroll period and source boundaries.
Usage: CHROMIUM_PATH=/path/to/chromium python scripts/qa-payroll-download.py http://127.0.0.1:4791
"""
import io
import os
from pathlib import Path
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

HEAD = ('ma_nv', 'ky_luong', 'luong_co_ban', 'phu_cap', 'bao_hiem',
        'thue_khau_tru', 'khau_tru_khac', 'thuc_nhan_khai_bao')
ROWS = [
    ('0007', '2026-12', 1200, 100, 150, 10, 0, 1141),
    ('0008', '2026-12', 2400, 200, 240, 50, 10, 2300),
    ('0009', '2026-11', 1000, 0, 0, 0, 0, 1000),
    ('0010', '2026-12', 1200, None, 0, 0, 0, 1200),
]
source = Workbook()
source.active.title = 'BangLuong'
for row in [HEAD, *ROWS]:
    source.active.append(row)
blob = io.BytesIO()
source.save(blob)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                               args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(accept_downloads=True, viewport={'width': 390, 'height': 820})
    page.goto(sys.argv[1] + '/payroll.html')
    elem = lambda key: page.locator('#payroll-' + key)
    elem('demo').click()
    expect(elem('save')).to_be_enabled()
    elem('period').fill('2026-12')
    expect(elem('confirm')).not_to_be_checked()
    expect(elem('save')).to_be_disabled()
    elem('confirm').check()
    elem('run').click()
    expect(elem('status')).to_contain_text('Chọn đúng một tệp')
    def upload(payload):
        elem('file').set_input_files({
            'name': 'luong-gia-lap.xlsx',
            'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'buffer': payload.getvalue(),
        })

    # Native number 7 with a padded display is not textual code "0007".
    source.active['A2'] = 7
    source.active['A2'].number_format = '0000'
    padded = io.BytesIO()
    source.save(padded)
    upload(padded)
    elem('confirm').check()
    elem('run').click()
    expect(elem('status')).to_contain_text('Mã nhân viên ở dòng Excel 2 không lưu dạng Văn bản')
    expect(elem('save')).to_be_disabled()
    upload(blob)
    expect(elem('confirm')).not_to_be_checked()
    elem('confirm').check()
    elem('run').click()
    expect(elem('status')).to_contain_text('1 khớp · 1 lệch · 2 không tính')
    with page.expect_download() as capture:
        elem('save').click()
    download = capture.value
    assert download.suggested_filename == 'doi_chieu_luong_2026-12.xlsx'
    book = load_workbook(io.BytesIO(Path(download.path()).read_bytes()), data_only=True)
    assert book.sheetnames == ['DoiChieu', 'GhiChu']
    lines = list(book['DoiChieu'].values)
    for idx, (code, month, salary, extra, insurance, tax, other, declared) in enumerate(ROWS[:2], 1):
        gross, deductions = salary + extra, insurance + tax + other
        net = gross - deductions
        assert lines[idx][:3] == (idx + 1, code, month)
        assert book['DoiChieu'].cell(row=idx + 1, column=2).data_type == 's'
        assert lines[idx][10:14] == (gross, deductions, net, declared - net)
    assert lines[3][3] == lines[4][3] == 'Không tính'
    assert lines[3][12] is None and lines[4][12] is None
    assert lines[5][3] == 'Tổng các dòng tính được' and lines[5][12:14] == (3440, 1)
    elem('period').fill('2026-11')
    expect(elem('confirm')).not_to_be_checked()
    expect(elem('save')).to_be_disabled()
    print('PASS: independently reopened actual December Excel; net 3440, mismatch +1, two excluded rows; scope confirmation cleared.')
