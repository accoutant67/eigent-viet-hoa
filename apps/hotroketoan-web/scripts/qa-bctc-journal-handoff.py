"""Open the real journal and BCTC downloads with separate accounting assertions."""
import io
import os
from pathlib import Path
import sys
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

def xlsx(name, rows):
    b = Workbook()
    for row in rows:
        b.active.append(row)
    buf = io.BytesIO()
    b.save(buf)
    return {'name': name + '.xlsx',
            'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'buffer': buf.getvalue()}

def download(page, locator):
    with page.expect_download() as waiter:
        locator.click()
    file = waiter.value
    raw = Path(file.path()).read_bytes()
    return file.suggested_filename, raw, load_workbook(io.BytesIO(raw), data_only=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                               args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(accept_downloads=True, viewport={'width': 390, 'height': 820})
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(sys.argv[1] + '/journal.html')
    j = lambda key: page.locator('#jour-' + key)
    j('use-seed').click()
    expect(j('export')).to_be_enabled()
    fake_name, fake_raw, _ = download(page, j('export'))
    j('period').fill('2026-08')
    j('accounts').set_input_files(xlsx('dau-ky-gia', [
        ('tai_khoan', 'du_no_dau', 'du_co_dau'), ('112', 100, 0), ('411', 0, 100),
        ('156', 0, 0), ('331', 0, 0)]))
    j('posts').set_input_files(xlsx('nhat-ky-gia', [
        ('ngay', 'chung_tu', 'dong', 'tai_khoan', 'ben', 'so_tien'),
        ('2026-08-03', '0001', 1, '156', 'Nợ', 40),
        ('2026-08-03', '0001', 2, '331', 'Có', 35),
        ('2026-08-03', '0001', 3, '112', 'Có', 5)]))
    j('run').click()
    expect(j('export')).to_be_enabled()
    name, raw, ledger = download(page, j('export'))
    assert ledger.sheetnames == ['Can doi', 'Pham vi']
    assert ledger['Pham vi']['B1'].value == '2026-08'
    assert next(v for v in ledger['Can doi'].values if v[0] == 'TONG') == ('TONG', 100, 100, 40, 40, 135, 135)

    page.goto(sys.argv[1] + '/bctc.html')
    b = lambda key: page.locator('#bctc-' + key)
    b('business').fill('Đơn vị kiểm thử · báo cáo riêng')
    b('period').fill('2026-07')
    def balance(filename, content):
        b('source').set_input_files({'name': filename, 'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                                     'buffer': content})
    balance(fake_name, fake_raw)
    b('mapping').set_input_files(xlsx('phan-loai', [
        ('tai_khoan', 'nhom', 'tinh_chat'),
        ('112', 'TAI_SAN', 'THONG_THUONG'), ('156', 'TAI_SAN', 'THONG_THUONG'),
        ('331', 'NO_PHAI_TRA', 'THONG_THUONG'), ('411', 'VON_CHU_SO_HUU', 'THONG_THUONG')]))
    def run():
        b('confirm').check()
        b('run').click()
    run()
    expect(b('status')).to_contain_text('Bảng cân đối giả lập')
    expect(b('download')).to_be_disabled()
    balance(name, raw)
    expect(b('confirm')).not_to_be_checked()
    run()
    expect(b('status')).to_contain_text('Kỳ trong sheet Pham vi là 2026-08')
    expect(b('download')).to_be_disabled()

    b('period').fill('2026-08')
    expect(b('confirm')).not_to_be_checked()
    edited = load_workbook(io.BytesIO(raw))
    edited['Pham vi']['B3'] = 'Không có; dư đầu và cuối để trống'
    altered = io.BytesIO()
    edited.save(altered)
    balance(name, altered.getvalue())
    run()
    expect(b('status')).to_contain_text('Bảng cân đối chưa có số dư đầu kỳ')
    expect(b('download')).to_be_disabled()
    balance(name, raw)
    expect(b('confirm')).not_to_be_checked()
    run()
    expect(b('status')).to_contain_text('Đã đối chiếu khớp')
    _, _, reviewed = download(page, b('download'))
    sheet = dict((row[0], row[1:]) for row in reviewed['Soat xet'].values)
    assert sheet['Tài sản'] == (100, 135)
    assert sheet['Nợ phải trả'] == (0, 35)
    assert sheet['Vốn chủ sở hữu'] == (100, 100)
    assert sheet['Tài sản trừ nguồn vốn'] == (0, 0)
    assert sheet['Kỳ ghi trong tệp Kiểm nhật ký'][0] == '2026-08'
    assert not errors, errors
    print('PASS: real two-sheet journal XLSX -> BCTC internal XLSX; demo, mismatched period and missing opening blocked; assets 135 = debt 35 + equity 100.')
