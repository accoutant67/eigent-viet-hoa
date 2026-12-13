"""Open the two browser downloads and independently verify source-period separation."""
import io
import os
import sys
from pathlib import Path
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

def source(name, rows):
    book = Workbook()
    for row in rows:
        book.active.append(row)
    buf = io.BytesIO()
    book.save(buf)
    return {'name': name + '.xlsx', 'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'buffer': buf.getvalue()}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                               args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(accept_downloads=True, viewport={'width': 390, 'height': 820})
    page.goto(sys.argv[1] + '/journal.html')
    elem = lambda key: page.locator('#jour-' + key)

    def download():
        with page.expect_download() as response:
            elem('export').click()
        downloaded = response.value
        return downloaded.suggested_filename, load_workbook(io.BytesIO(Path(downloaded.path()).read_bytes()))

    def sources(month, opening, movement):
        elem('accounts').set_input_files(source('tai-khoan-gia', [
            ('tai_khoan', 'du_no_dau', 'du_co_dau'), ('112', opening, 0), ('411', 0, opening),
            ('156', 0, 0), ('331', 0, 0)]))
        elem('posts').set_input_files(source('nhat-ky-gia', [
            ('ngay', 'chung_tu', 'dong', 'tai_khoan', 'ben', 'so_tien'),
            (month + '-03', '0001', 1, '156', 'Nợ', movement),
            (month + '-03', '0001', 2, '331', 'Có', movement - 5),
            (month + '-03', '0001', 3, '112', 'Có', 5)]))

    elem('use-seed').click()
    expect(elem('result')).to_contain_text('Giả lập')
    name, book = download()
    assert name.startswith('gia_lap_') and book['Pham vi']['B2'].value == 'Dữ liệu giả lập, không ghi sổ'
    elem('period').fill('2026-08')
    expect(elem('export')).to_be_disabled()
    elem('run').click()
    expect(elem('status')).to_contain_text('Thiếu danh mục')
    sources('2026-08', 100, 40)
    elem('run').click()
    expect(elem('export')).to_be_enabled()
    name, book = download()
    assert name == 'can_doi_phat_sinh_soat_xet_2026-08.xlsx'
    assert book['Pham vi']['B1'].value == '2026-08'
    rows = {row[0]: row[1:] for row in book['Can doi'].values if row[0] is not None}
    assert rows['112'] == (100, 0, 0, 5, 95, 0)
    assert rows['156'] == (0, 0, 40, 0, 40, 0)
    assert rows['331'] == (0, 0, 0, 35, 0, 35)
    assert rows['TONG'] == (100, 100, 40, 40, 135, 135)
    elem('period').fill('2026-09')
    expect(elem('posts-name')).to_have_text('Chưa chọn tệp.')
    expect(elem('accounts-name')).to_have_text('Chưa chọn tệp.')
    expect(elem('export')).to_be_disabled()
    sources('2026-09', 220, 70)
    elem('run').click()
    name, book = download()
    assert name.endswith('2026-09.xlsx') and not name.startswith('gia_lap_')
    assert book['Pham vi']['B1'].value == '2026-09'
    total = next(row for row in book['Can doi'].values if row[0] == 'TONG')
    assert total == ('TONG', 220, 220, 70, 70, 285, 285)
    print('PASS: sample, August and September distinct; both inputs cleared on period switch and totals verified.')
