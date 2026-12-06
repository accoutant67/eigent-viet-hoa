"""Replay isolated roll-forward control in Chromium using only fictitious workbooks."""
from pathlib import Path
import os
import sys
from tempfile import TemporaryDirectory
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    d = Path(tmp)
    headers = 'don_vi che_do ngay tai_khoan doi_tuong du_no du_co'.split()
    base = [('131', 'KH-0001', 100, 0), ('131', 'KH-0002', 50, 0), ('331', 'NCC-0001', 0, 150)]

    def write(name, date, rows):
        b = Workbook()
        b.active.append(headers)
        for r in rows:
            b.active.append(('DV-MAU', 'TT133-2016', date, *r))
        path = d / (name + '.xlsx')
        b.save(path)
        return path

    before = write('before', '2025-09-30', base)
    after = write('after', '2025-10-01', base)
    altered = write('altered', '2025-10-01', [('131', 'KH-0001', 99, 0),
                                             ('131', 'KH-0002', 51, 0), base[2]])
    missing = write('missing', '2025-10-01', [('131', 'KH-0003', 100, 0), *base[1:]])
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
                                 args=['--no-sandbox', '--single-process', '--disable-gpu'])
    origin = sys.argv[1].rstrip('/')
    page = browser.new_page(viewport={'width': 390, 'height': 844}, accept_downloads=True)
    errors, outside = [], []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.on('request', lambda req: outside.append(req.url) if not req.url.startswith(origin + '/') else None)
    page.goto(origin + '/opening-review.html')
    e = lambda s: page.locator('#carry-' + s)
    assert page.evaluate('document.documentElement.scrollWidth') == 390
    e('entity').fill('DV-MAU')
    e('regime').select_option('TT133-2016')
    e('priorDate').fill('2025-09-30')
    e('currentDate').fill('2025-10-01')
    e('prior').set_input_files(before)
    e('current').set_input_files(after)

    def output(name):
        with page.expect_download() as download:
            e('save').click()
        path = d / ('output-' + name + '.xlsx')
        download.value.save_as(str(path))
        w = load_workbook(path, read_only=True)
        assert w.sheetnames == ['DoiChieu', 'PhamVi']
        return list(w['DoiChieu'].values)

    e('confirm').check()
    e('run').click()
    expect(e('status')).to_contain_text('0 dòng chênh')
    good = output('good')
    assert good[1] == ('131', 'KH-0001', 2, 2, 100, 0, 100, 0, 0, 0, 'Khớp')
    e('current').set_input_files(altered)
    expect(e('confirm')).not_to_be_checked()
    expect(e('save')).to_be_disabled()
    e('confirm').check()
    e('run').click()
    expect(e('status')).to_contain_text('2 dòng chênh')
    changes = output('changed')
    assert changes[1][8:10] == (-1, 0) and changes[2][8:10] == (1, 0)
    e('current').set_input_files(missing)
    e('confirm').check()
    e('run').click()
    expect(e('out')).to_contain_text('không tự điền 0')
    expect(e('save')).to_be_disabled()
    assert not errors and not outside, (errors, outside)
    print('Chromium 390px: 2 workbooks reopened; balanced but mismatched keys and missing counterparty blocked or flagged')
