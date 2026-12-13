"""Native private roundtrip: data deliberately hidden in Excel must never auto-download."""
import argparse
import os
from io import BytesIO
from xml.etree import ElementTree as ET
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect
from runpy import run_path
serve = run_path('scripts/qa-excel-xml-formula-cache.py')['serve']

MARKER = 'NO-EXPORT-042013'
NS = {'x': 'urn:skillketoan:excel-data:1'}

def fixture(mode):
    wb = Workbook()
    sh = wb.active
    sh.title = 'Sổ & thu'
    sh.append(['0007', 12, 'đã thu'])
    if mode != 'visible':
        if mode in {'row', 'empty row'}:
            sh.row_dimensions[3].hidden = True
            if mode == 'row':
                sh['A3'] = MARKER
        if mode in {'col', 'empty col'}:
            sh.column_dimensions.group('F', 'H', hidden=True)
            if mode == 'col':
                sh['G2'] = MARKER
        if mode in {'hidden', 'veryHidden', 'empty sheet'}:
            other = wb.create_sheet('Phụ lục')
            other.sheet_state = 'hidden' if mode == 'empty sheet' else mode
            if mode != 'empty sheet':
                other['A1'] = MARKER
    out = BytesIO()
    wb.save(out)
    raw = out.getvalue()
    reopened = load_workbook(BytesIO(raw))
    assert (reopened.worksheets[0]['A1'].value, reopened.worksheets[0]['B1'].value) == ('0007',12)
    if mode == 'row':
        assert reopened.active.row_dimensions[3].hidden and reopened.active['A3'].value == MARKER
    if mode == 'col':
        dim = reopened.active.column_dimensions['F']
        assert dim.hidden and dim.min == 6 and dim.max == 8 and reopened.active['G2'].value == MARKER
    if mode in {'hidden', 'veryHidden'}:
        assert reopened['Phụ lục'].sheet_state == mode and reopened['Phụ lục']['A1'].value == MARKER
    return {'name': 'fixture.xlsx', 'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'buffer': raw}

def roundtrip(p, base, *, red=False):
    p.goto(base+'/excel-xml.html')
    expect(p.get_by_text('Đây là XML dữ liệu, không phải tờ khai nhập vào HTKK.', exact=False)).to_be_visible()
    control=p.locator('#convert-file')
    status=p.locator('#convert-status')
    red_seen=[]
    for mode, address in [('row', 'A3'), ('col','G2'), ('hidden','A1'), ('veryHidden','A1')]:
        if red:
            with p.expect_download() as handle:
                control.set_input_files(fixture(mode))
            parsed=ET.fromstring(handle.value.path().read_bytes())
            assert MARKER in [el.text for el in parsed.findall('.//x:value',NS)]
            expect(status).to_contain_text('Đã tạo')
            red_seen.append(mode)
        else:
            seen=[]
            handler=lambda item: seen.append(item)
            p.on('download',handler)
            control.set_input_files(fixture(mode))
            expect(status).to_contain_text('Chưa chuyển được')
            expect(status).to_contain_text(address)
            expect(status).to_contain_text('Phụ lục' if 'idden' in mode else 'Sổ & thu')
            expect(status).not_to_contain_text(MARKER)
            expect(p.locator('#convert-download')).to_be_disabled()
            p.remove_listener('download',handler)
            assert not seen, seen
    if red:
        print('RED: reopened XML includes hidden marker (auto-download):', ', '.join(red_seen))
        return
    for mode in ['visible','empty row','empty col','empty sheet']:
        with p.expect_download() as handle:
            control.set_input_files(fixture(mode))
        parsed=ET.fromstring(handle.value.path().read_bytes())
        assert parsed.tag == '{urn:skillketoan:excel-data:1}workbook'
        assert [(el.attrib['ref'],el.find('x:value',NS).text) for el in parsed.findall('.//x:cell',NS)] == [('A1','0007'),('B1','12'),('C1','đã thu')]
        expect(status).to_contain_text('Đã tạo')
        expect(p.locator('#convert-download')).to_be_enabled()
    print('GREEN: populated hidden row/grouped column/hidden and veryHidden sheets held; visible and empty hidden inputs reopened exactly.')

if __name__=='__main__':
    a=argparse.ArgumentParser()
    a.add_argument('dist')
    a.add_argument('--red',action='store_true')
    args=a.parse_args()
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=os.environ.get('SKILL_TEST_CHROMIUM','bankqa-0300/chrome/chromium'), args=['--no-sandbox','--single-process','--disable-gpu'])
        roundtrip(browser.new_page(viewport={'width':390,'height':850},accept_downloads=True),serve(args.dist),red=args.red)
