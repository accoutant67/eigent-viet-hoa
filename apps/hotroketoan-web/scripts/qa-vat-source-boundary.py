"""Browser test for 01/GTGT source switching, synthetic TT80/2025 only."""
import io
import os
import sys

from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

header = ['ngay', 'so', 'ky_hieu', 'mst_ban', 'mst_mua', 'trang_thai',
          'tien_hang', 'tien_thue', 'tong', 'ct_hang', 'ct_thue']
payer = '0000000020'
seller = '0000000030'
buyer = '0000000040'


def upload(element, name, invoice):
    wb = Workbook()
    wb.active.append(header)
    wb.active.append(invoice)
    binary = io.BytesIO()
    wb.save(binary)
    element.set_input_files({'name': name + '.xlsx', 'buffer': binary.getvalue(),
                             'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})


with sync_playwright() as tool:
    browser = tool.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                                   args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(accept_downloads=True, viewport={'width': 390, 'height': 820})
    page.goto(sys.argv[1] + '/vat.html')
    ele = lambda i: page.locator('#vat-' + i)
    ele('example').click()
    expect(ele('status')).to_contain_text('Đã điền bảng kê')
    expect(ele('mst')).to_have_value('0000000001')
    upload(ele('file-buy'), 'mua-thu', ['2025-03-05', '001', 'THU', seller, payer,
                                        'NORMAL', 60000000, 6000000, 66000000, '23', '24'])
    for field in ['mst', 'opening', 'deduct']:
        expect(ele(field)).to_have_value('')
    expect(ele('scope')).not_to_be_checked()
    expect(ele('filename-sell')).to_have_text('Chưa chọn tệp.')
    expect(ele('export-xlsx')).to_be_disabled()
    upload(ele('file-sell'), 'ban-thu', ['2025-03-19', '002', 'THU', payer, buyer,
                                        'NORMAL', 100000000, 10000000, 110000000, '32', '33'])
    ele('period').fill('2025-03')
    ele('ver').select_option('TT80')
    ele('mst').fill(payer)
    ele('opening').fill('1000000')
    ele('deduct').fill('6000000')
    ele('scope').check()
    ele('run').click()
    expect(ele('status')).to_contain_text('Đã điền bảng kê')
    ele('approve').check()
    with page.expect_download() as download:
        ele('export-xlsx').click()
    out = load_workbook(io.BytesIO(download.value.path().read_bytes()), data_only=True)
    got = {str(row[0]): row[2] for row in list(out['ChiTieu'].values)[1:]}
    assert {k: got[k] for k in ['22', '23', '24', '25', '32', '33', '36']} == {
        '22': 1000000, '23': 60000000, '24': 6000000, '25': 6000000,
        '32': 100000000, '33': 10000000, '36': 4000000}
    upload(ele('file-buy'), 'mua-thay-the', ['2025-03-05', '001', 'THU', seller, payer,
                                            'NORMAL', 65000000, 6500000, 71500000, '23', '24'])
    expect(ele('deduct')).to_have_value('')
    expect(ele('opening')).to_have_value('1000000')
    expect(ele('scope')).not_to_be_checked()
    expect(ele('export-xlsx')).to_be_disabled()
    ele('run').click()
    expect(ele('status')).to_contain_text('Xác nhận phạm vi')
    ele('scope').check()
    ele('deduct').fill('6500000')
    ele('run').click()
    expect(ele('status')).to_contain_text('Đã điền bảng kê')
    ele('approve').check()
    with page.expect_download() as download:
        ele('export-xlsx').click()
    out = load_workbook(io.BytesIO(download.value.path().read_bytes()), data_only=True)
    got = {str(row[0]): row[2] for row in list(out['ChiTieu'].values)[1:]}
    assert [got[k] for k in ['23', '24', '25', '36']] == [65000000, 6500000, 6500000, 3500000]
    # Same workbook is deliberately re-reviewed under a different filing scope.
    ele('period').fill('2025-Q1')
    expect(ele('opening')).to_have_value('')
    expect(ele('deduct')).to_have_value('')
    expect(ele('scope')).not_to_be_checked()
    expect(ele('export-xlsx')).to_be_disabled()
    ele('run').click()
    expect(ele('status')).to_contain_text('Xác nhận phạm vi')
    ele('opening').fill('900000')
    ele('deduct').fill('6500000')
    ele('scope').check()
    ele('run').click()
    expect(ele('status')).to_contain_text('Đã điền bảng kê')
    ele('approve').check()
    with page.expect_download() as download:
        ele('export-xlsx').click()
    assert '2025-Q1' in download.value.suggested_filename
    out = load_workbook(io.BytesIO(download.value.path().read_bytes()), data_only=True)
    got = {str(row[0]): row[2] for row in list(out['ChiTieu'].values)[1:]}
    assert [got[k] for k in ['22', '25', '36']] == [900000, 6500000, 3500000]
    # Reconfirmations also cannot leak when taxpayer or form identifiers change.
    for field, value in [('mst', '0000000021'), ('ver', 'TT89')]:
        ele('opening').fill('900000')
        ele('deduct').fill('6500000')
        ele('scope').check()
        if field == 'ver':
            ele(field).select_option(value)
        else:
            ele(field).fill(value)
        expect(ele('opening')).to_have_value('')
        expect(ele('deduct')).to_have_value('')
        expect(ele('scope')).not_to_be_checked()
        expect(ele('export-xlsx')).to_be_disabled()
    browser.close()
print('PASS: removes tutorial inputs when adding a workbook; input source change invalidates deduction and scope; reopened three TT80 XLSX exports and reconfirmed the quarter.')
