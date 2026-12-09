"""Use Chromium and openpyxl to verify literal identifiers and exact quantities."""
import io
import os
import sys
from decimal import Decimal
from pathlib import Path
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

OPEN = ('ma_hang', 'don_vi', 'ton_dau', 'ton_cuoi_doi_chieu')
MOVE = ('ngay', 'so_ct', 'dong', 'ma_hang', 'don_vi', 'loai', 'so_luong')

def source(label, rows, padded=None):
    book = Workbook()
    for row in rows:
        book.active.append(row)
    if padded:
        book.active[padded].number_format = '0000'
    buf = io.BytesIO()
    book.save(buf)
    return {'name': label + '.xlsx', 'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'buffer': buf.getvalue()}

opening = [OPEN, ('0004', 'cái', 4, 3.66), ('4', 'cái', 10, 10)]
moves = [MOVE, ('2026-11-09', '0001', 1, '0004', 'cái', 'XUAT', 1.5),
         ('2026-11-04', '0002', 1, '0004', 'cái', 'NHAP', 1.125)]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                               args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(accept_downloads=True, viewport={'width': 390, 'height': 820})
    errors, external = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: external.append(r.url) if not r.url.startswith(sys.argv[1]+'/') else None)
    page.goto(sys.argv[1] + '/inventory.html')
    elem = lambda key: page.locator('#inv-' + key)
    elem('period').fill('2026-11')
    elem('opening').set_input_files(source('ton-dau-gia', [OPEN, (4, 'cái', 4, 3.66)], 'A2'))
    elem('moves').set_input_files(source('nhap-xuat-gia', moves))
    elem('run').click()
    expect(elem('status')).to_contain_text('Tồn đầu: ma_hang dòng Excel 2')
    expect(elem('save')).to_be_disabled()
    elem('opening').set_input_files(source('ton-dau-gia', opening))
    elem('moves').set_input_files(source('nhap-xuat-gia', [MOVE, ('2026-11-09', 1, 1, '0004', 'cái', 'XUAT', 1.5)], 'B2'))
    elem('run').click()
    expect(elem('status')).to_contain_text('Nhập xuất: so_ct dòng Excel 2')
    expect(elem('save')).to_be_disabled()
    elem('moves').set_input_files(source('nhap-xuat-gia', moves))
    elem('run').click()
    expect(elem('status')).to_contain_text('2/2 dòng đã tính')
    with page.expect_download() as download:
        elem('save').click()
    book = load_workbook(io.BytesIO(Path(download.value.path()).read_bytes()))
    assert (book['NhapXuatTon']['A2'].value, book['NhapXuatTon']['A3'].value) == ('0004', '4')
    assert book['NhapXuatTon']['A2'].data_type == 's'
    close = Decimal('4') + Decimal('1.125') - Decimal('1.5')
    assert Decimal(str(book['NhapXuatTon']['F2'].value)) == close == Decimal('3.625')
    assert Decimal(str(book['NhapXuatTon']['H2'].value)) == close - Decimal('3.66') == Decimal('-0.035')
    assert [cell.value for cell in book['DongDaTinh']['C'][1:]] == ['0002', '0001']
    baseline = '--baseline' in sys.argv[2:]
    total, trace = book['NhapXuatTon'], book['DongDaTinh']
    if baseline:
        assert total['F2'].data_type == 's' and trace['H2'].data_type == 's'
        print('A: downloadable workbook contains decimal quantity as text, not numeric cells.')
    else:
        assert [total[f'{col}2'].data_type for col in 'CDEFGH'] == ['n']*6
        assert trace['H2'].data_type == trace['I2'].data_type == 'n'
        assert total['F3'].value == 10 and total['D3'].value == 0
        assert trace['C2'].data_type == 's'
        elem('opening').set_input_files(source('ton-khong-kiem-ke', [OPEN, ('0004','cái',4,None)]))
        elem('run').click()
        with page.expect_download() as download:
            expect(elem('save')).to_be_enabled()
            elem('save').click()
        reopen = load_workbook(io.BytesIO(Path(download.value.path()).read_bytes()))['NhapXuatTon']
        assert reopen['G2'].value is None and reopen['H2'].value is None
        elem('opening').set_input_files(source('ton-khong-bieu-dien-duoc', [OPEN, ('0004','cái','999999999999.999',None)]))
        elem('moves').set_input_files(source('nhap-qua-gioi-han', [MOVE, ('2026-11-09','0001',1,'0004','cái','NHAP','0.002')]))
        elem('run').click()
        expect(elem('status')).to_contain_text('NhapXuatTon!F2')
        expect(elem('output')).to_contain_text('1000000000000.001')
        expect(elem('save')).to_be_disabled()
        print('B: Excel quantities numeric, exact IDs, zero vs blank, export blocked for harmful rounding.')
    assert not errors and not external, (errors, external)
