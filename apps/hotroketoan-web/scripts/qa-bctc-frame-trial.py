"""Verify private sanitized synthetic frames; no real workbook is required or copied to repo."""
import hashlib
import os
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

origin, folder = sys.argv[1].rstrip('/'), Path(sys.argv[2])
before = [next(folder.glob(f'0{i}-*.xlsx')) for i in range(1, 4)]
source_hashes = [hashlib.sha256(x.read_bytes()).digest() for x in before]
sheet_key = 'xl/worksheets/sheet1.xml'
targets = [[('D64', 2830000000, 'D11+D33'), ('D106', 2830000000, 'D71+D89'),
            ('D12', 1390000000, 'D13+D14'), ('E64', 1800000000, 'E11+E33')],
           [('D29', 360000000, 'D26-D27-D28')],
           [('D29', -330000000, 'D22+D23+D24+D25+D26+D27+D28'), ('D41', 1390000000, 'D38+D39+D40')]]

with TemporaryDirectory() as tmp, sync_playwright() as pw:
    root = Path(tmp)
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
                                 args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, accept_downloads=True)
    errors, outside = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: outside.append(r.url) if not r.url.startswith(origin + '/') else None)
    page.goto(origin + '/bctc-frame-trial.html')
    e = lambda name: page.locator('#frame-' + str(name))
    assert page.evaluate('document.documentElement.scrollWidth') == 390
    for i, f in enumerate(before):
        e(i).set_input_files(f)
    e('run').click()
    expect(e('status')).to_contain_text('Ba khung đúng')
    expect(e('downloads').locator('a')).to_have_count(0)
    e('export').click()
    expect(page.get_by_role('button', name='XML (chưa xác minh)')).to_be_disabled()
    e('cancel').click()
    expect(e('downloads').locator('a')).to_have_count(0)
    e('export').click()
    e('xlsx').click()
    expect(e('downloads').locator('a')).to_have_count(3)
    outs = []
    for i in range(3):
        with page.expect_download() as downloaded:
            e('downloads').locator('a').nth(i).click()
        out = root / f'out-{i}.xlsx'
        downloaded.value.save_as(out)
        outs.append(out)
    for i, (inp, out) in enumerate(zip(before, outs)):
        with ZipFile(inp) as first, ZipFile(out) as second:
            assert set(first.namelist()) == set(second.namelist())
            assert all(first.read(name) == second.read(name) for name in first.namelist() if name != sheet_key)
            x, y = first.read(sheet_key), second.read(sheet_key)
            strip = lambda xml: re.sub(rb'(<(?:x:)?v>)-?\d+(</(?:x:)?v>)', rb'\1#\2', xml)
            assert strip(x) == strip(y)
        f, g, v = (load_workbook(p, data_only=flag)['IN']
                   for p, flag in [(inp, False), (out, False), (out, True)])
        for loc, val, formula in targets[i]:
            assert v[loc].value == val, (loc, v[loc].value, val)
            assert g[loc].value == '=' + formula
        if len(sys.argv) > 3:
            ref = next(Path(sys.argv[3]).glob(f'0{i+1}-*.xlsx'))
            baseline = load_workbook(ref, data_only=True)['IN']
            assert list(v.values) == list(baseline.values)
        assert tuple(str(r) for r in f.merged_cells.ranges) == tuple(str(r) for r in g.merged_cells.ranges)
        for row in f:
            for cell in row:
                if not cell.coordinate or cell.value is None:
                    continue
                after = g[cell.coordinate]
                assert cell.style_id == after.style_id
                if cell.data_type in ('f', 's'):
                    assert cell.value == after.value
        if i > 0:
            assert all(v[f'E{j}'].value is None for j in range(13, 30 if i == 1 else 41))
    assert [hashlib.sha256(x.read_bytes()).digest() for x in before] == source_hashes
    altered = root / 'test-edited.xlsx'
    altered.write_bytes(before[0].read_bytes() + b'changed')
    e(0).set_input_files(altered)
    expect(e('export')).to_be_disabled()
    expect(e('downloads').locator('a')).to_have_count(0)
    e('run').click()
    expect(e('status')).to_contain_text('không đúng bản giả lập')
    expect(e('export')).to_be_disabled()
    assert not errors and not outside, (errors, outside)
    print('Three Excel downloads opened in openpyxl; shape, XML parts, formulas, styles, caches and fail-closed verified.')
