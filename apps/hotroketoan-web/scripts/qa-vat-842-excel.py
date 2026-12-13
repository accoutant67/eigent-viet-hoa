"""Independently reopen actual browser XLSX downloads against the pinned blank."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from lxml import etree
from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright

url, blank, browser = sys.argv[1:]
source = Path(blank).read_bytes()
assert sha256(source).hexdigest() == '8ee417250cab8a8bd97d0e4bc9e24213fecbf0ef618270a586d02ec99094913f'
b0 = load_workbook(BytesIO(source))
cells = {'P37': 1000000, 'J40': 60000000, 'L40': 6000000, 'J41': 0, 'L41': 0,
         'L42': 6000000, 'J44': 0, 'J46': 20000000, 'J47': 40000000, 'L47': 2000000,
         'J48': 100000000, 'L48': 10000000, 'J49': 0}
totals = {'L37': 1000000, 'J45': 160000000, 'L45': 12000000, 'J50': 160000000,
          'L50': 12000000, 'L51': 6000000, 'L57': 5000000, 'L59': 5000000, 'L60': 0, 'L62': 0}
with sync_playwright() as p, TemporaryDirectory() as tmp:
    chrome = p.chromium.launch(executable_path=browser, args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = chrome.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    errors, downloads = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('download', lambda d: downloads.append(d.suggested_filename))
    page.goto(url.rstrip('/')+'/vat-842-trial.html')
    def loc(k):
        return page.locator('#trial-'+k)
    def run():
        loc('confirm').check()
        loc('run').click()
    loc('demo').click()
    loc('period').select_option('2025-Q1')
    run()
    loc('export').click()
    loc('save-excel').click()
    expect(loc('file-status')).to_contain_text('chọn mẫu Excel')
    loc('cancel').click()
    bad = Path(tmp)/'wrong.xlsx'
    bad.write_bytes(source+b'X')
    loc('template').set_input_files(bad)
    loc('export').click()
    loc('save-excel').click()
    expect(loc('file-status')).to_contain_text('Mẫu không trùng')
    loc('cancel').click()
    assert not downloads
    loc('template').set_input_files(blank)
    loc('period').select_option('2025-03')
    run()
    loc('export').click()
    expect(loc('save-excel')).to_be_disabled()
    expect(loc('file-status')).to_contain_text('chưa có đúng khung')
    loc('cancel').click()
    assert not downloads
    term,heading='2025-Q1','Quý 1 năm 2025'
    for opening,deductible,expected36,pay,carry in [
        (1000000,6000000,6000000,5000000,0),(1000000,5500000,6500000,5500000,0),
        (6000000,6000000,6000000,0,0),(10000000,6000000,6000000,0,4000000)]:
        loc('period').select_option(term)
        loc('22').fill(str(opening))
        loc('25').fill(str(deductible))
        row=dict(cells,P37=opening,L42=deductible)
        sums=dict(totals,L37=opening,L51=expected36,L57=pay,L59=pay,L60=carry,L62=carry)
        run()
        money=lambda number: f'{number:,}'.replace(',','.')
        expect(loc('status')).to_contain_text(f'[40] {money(pay)} đồng · [43] {money(carry)} đồng.')
        loc('export').click()
        with page.expect_download() as event:
            loc('save-excel').click()
        output=event.value.path().read_bytes()
        assert event.value.suggested_filename==f'01-GTGT-TT80-842-{term}-GIA-LAP-KHONG-NOP.xlsx'
        b=load_workbook(BytesIO(output))
        v=load_workbook(BytesIO(output),data_only=True)
        ws=v['Tờ khai']; original=b0['Tờ khai']; result=b['Tờ khai']
        for cell,value in (row|sums|{'G8':heading,'D10':'GIA LAP - KHONG NOP'}).items():
            assert ws[cell].value==value,(term,cell,ws[cell].value,value)
            assert result[cell].style_id==original[cell].style_id,(term,cell)
        for cell in sums.keys()|{'G8','D10'}:
            assert result[cell].value==original[cell].value
        for cell in ('L53','L54','L55','L58','L61'):
            assert ws[cell].value is None
        h=v['Header']
        assert (h['V46'].value,h['V47'].value,h['V48'].value)==(None,'1','2025')
        assert b['Header']['V46'].value==b0['Header']['V46'].value
        subset={'xl/worksheets/sheet1.xml':set(row)|set(sums)|{'G8','D10'},
                'xl/worksheets/sheet11.xml':{'C3','V47','V48'}}
        with ZipFile(BytesIO(source)) as a, ZipFile(BytesIO(output)) as z:
            assert set(a.namelist())==set(z.namelist())
            for name in a.namelist():
                if name not in subset:
                    assert a.read(name)==z.read(name),name
                    continue
                def exclude_slots(data):
                    doc=etree.fromstring(data)
                    for c in doc.findall('.//{*}c'):
                        if c.attrib.get('r') in subset[name]:
                            c.getparent().remove(c)
                    return etree.tostring(doc,method='c14n')
                assert exclude_slots(a.read(name))==exclude_slots(z.read(name)),name
        print(term,heading,'[40]',ws['L59'].value,'[43]',ws['L62'].value,'exact slots only')
    # The old path allowed export even if an independent previous [43] differed by VND 1.
    loc('carry-use').check()
    loc('carry-period').select_option('2024-Q4')
    run()
    expect(loc('status')).to_contain_text('Cần nhập riêng [43]')
    expect(loc('export')).to_be_disabled()
    loc('carry-43').fill('9999999')
    run()
    expect(loc('status')).to_contain_text('không khớp [43]')
    expect(loc('export')).to_be_disabled()
    expect(loc('22')).to_have_value('10000000')
    loc('carry-43').fill('10000000')
    run()
    expect(loc('out')).to_contain_text('Nhập · khớp [43] quý IV/2024')
    loc('export').click()
    with page.expect_download() as event:
        loc('save-excel').click()
    match = event.value.path().read_bytes()
    assert match == output, 'Cross-check must not modify the frame or introduce new values'
    loc('carry-43').fill('0')
    expect(loc('export')).to_be_disabled()
    loc('22').fill('0')
    run()
    expect(loc('status')).to_contain_text('Đã so [22] với [43]')
    expect(loc('status')).to_contain_text('[40] 6.000.000 đồng')
    loc('period').select_option('2025-03')
    expect(loc('carry')).to_be_visible()
    expect(loc('carry-period')).to_have_value('')
    loc('period').select_option('2025-Q1')
    expect(loc('carry-43')).to_have_value('')
    expect(loc('carry-use')).not_to_be_checked()
    run()
    expect(loc('status')).to_contain_text('Chưa đối chiếu [43]')
    loc('29').fill('')
    run()
    expect(loc('status')).to_contain_text('Điền đủ')
    expect(loc('export')).to_be_disabled()
    assert len(downloads)==5 and not errors
    chrome.close()
