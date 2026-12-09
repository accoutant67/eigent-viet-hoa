"""Chromium download and upload checks for framed payroll workbooks.
Usage: CHROMIUM_PATH=/path/to/chromium python scripts/qa-payroll-frames.py http://127.0.0.1:4791
"""
import io
import os
from pathlib import Path
import sys

from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright

HEAD = ('ma_nv', 'ky_luong', 'luong_co_ban', 'phu_cap', 'bao_hiem',
        'thue_khau_tru', 'khau_tru_khac', 'thuc_nhan_khai_bao')
ROWS = [
    ('0007', '2026-12', 1200, 100, 150, 10, 0, 1141),
    ('0008', '2026-12', 2400, 200, 240, 50, 10, 2300),
    ('0009', '2026-11', 1000, 0, 0, 0, 0, 1000),
    ('0010', '2026-12', 1200, None, 0, 0, 0, 1200),
]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                               args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(accept_downloads=True, viewport={'width': 390, 'height': 820})
    page.goto(sys.argv[1] + '/payroll.html')
    elem = lambda key: page.locator('#payroll-' + key)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    if '--draft' not in sys.argv:
        assert elem('demo').count() == 0
    with page.expect_download() as sample_capture:
        elem('sample').click()
    sample = sample_capture.value
    assert sample.suggested_filename == 'Mau-bang-luong-trong.xlsx'
    source = load_workbook(io.BytesIO(sample.path().read_bytes()))
    assert source.sheetnames == ['BangLuong']
    grid = source.active
    assert (grid.max_row, grid.max_column) == (25, 8)
    assert tuple(c.value for c in grid[1]) == HEAD
    assert all(c.value in (None, '') for row in grid.iter_rows(min_row=2) for c in row)
    assert grid.freeze_panes == 'A2' and grid['A1'].fill.fgColor.rgb == 'FF17466D'
    assert grid['A25'].border.left.style == 'thin' and grid['H25'].border.bottom.style == 'thin'
    assert grid['A2'].number_format == grid['B2'].number_format == '@'
    for i, row in enumerate(ROWS, 2):
        for j, v in enumerate(row, 1):
            grid.cell(i, j).value = v
    blob = io.BytesIO()
    source.save(blob)
    elem('period').fill('2026-12')
    elem('file').set_input_files({'name': 'luong-gia-lap.xlsx', 'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                                  'buffer': blob.getvalue()})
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
    detail, notes = book['DoiChieu'], book['GhiChu']
    assert detail.freeze_panes == notes.freeze_panes == 'A2'
    assert detail.auto_filter.ref == 'A1:O5'
    assert detail['O5'].border.bottom.style == notes['C2'].border.right.style == 'thin'
    assert len(notes['C2'].value) > 60
    assert detail['B2'].data_type == 's' and detail['M2'].data_type == 'n'
    lines = list(book['DoiChieu'].values)
    for idx, (code, month, salary, extra, insurance, tax, other, declared) in enumerate(ROWS[:2], 1):
        gross, deductions = salary + extra, insurance + tax + other
        net = gross - deductions
        assert lines[idx][:3] == (idx + 1, code, month)
        assert lines[idx][10:14] == (gross, deductions, net, declared - net)
    assert lines[3][3] == lines[4][3] == 'Không tính'
    assert lines[3][12] is None and lines[4][12] is None
    assert lines[5][3] == 'Tổng các dòng tính được' and lines[5][12:14] == (3440, 1)
    elem('period').fill('2026-11')
    expect(elem('save')).to_be_disabled()
    assert not errors
    print('PASS: 24 blank framed rows reimported unchanged; both reports framed; net 3440, +1 difference, two excluded rows; no public test control.')
