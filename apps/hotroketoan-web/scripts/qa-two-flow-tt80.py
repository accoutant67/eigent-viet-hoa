from io import BytesIO
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect
import sys

parent=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

s=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=Path(sys.argv[2]).resolve()))
Thread(target=s.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{s.server_port}"
values={'22':'1000000','23':'60000000','24':'6000000','23a':'24000000','24a':'1200000','25':'6000000',
        '26':'7000000','29':'20000000','30':'10000000','31':'500000','base8':'0','tax8':'0',
        'base10':'30000000','tax10':'3000000','32a':'3000000'}
native={'P37':1000000,'J40':60000000,'L40':6000000,'J41':24000000,'L41':1200000,'L42':6000000,
        'J44':7000000,'J46':20000000,'J47':10000000,'L47':500000,'J48':30000000,'L48':3000000,'J49':3000000}
blank=Path(sys.argv[3]).resolve()
with sync_playwright() as p:
    chrome=p.chromium.launch(executable_path=str(Path(sys.argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=chrome.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    requests=[]; errors=[]
    page.on('request',lambda r: requests.append(r.url));page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(base+'/lap-to-khai.html')
    field=lambda k: page.locator(f'#guided-form input[name="{k}"]')
    cell=lambda k: page.locator(f'#guided-value-{k}')
    status=page.locator('#guided-status')
    exp=page.locator('#guided-export')
    simple=page.locator('#guided-export-review')
    select=page.locator('#guided-period')
    expect(select).to_have_value('')
    assert all(v=='' for v in page.locator('#guided-form input:not([type=checkbox])').evaluate_all('(xs)=>xs.map(x=>x.value)'))
    expect(exp).to_be_disabled();expect(cell('22')).to_have_text('—')
    select.select_option('2025-03')
    field('22').fill(values['22']);expect(cell('22')).to_have_text('1.000.000');expect(cell('36')).to_have_text('—')
    for k,v in values.items(): field(k).fill(v)
    expect(cell('32')).to_have_text('30.000.000');expect(cell('33')).to_have_text('3.000.000')
    expect(cell('34')).to_have_text('70.000.000');expect(cell('36')).to_have_text('-2.500.000')
    expect(cell('43')).to_have_text('—')
    field('scope').check()
    expect(cell('40')).to_have_text('0');expect(cell('43')).to_have_text('3.500.000')
    field('31').fill('500002')
    expect(status).to_contain_text('nhóm 5% lệch quá 1 đồng')
    expect(cell('43')).to_have_text('—')
    expect(simple).to_be_disabled()
    field('31').fill(values['31'])
    expect(cell('43')).to_have_text('3.500.000')
    expect(exp).to_be_disabled()
    with page.expect_download() as d: simple.click()
    report=load_workbook(BytesIO(d.value.path().read_bytes()))
    assert report.sheetnames==['Chi tieu','Pham vi']
    assert 'không phải tờ khai' in report['Pham vi']['A2'].value
    assert {r[0]:r[2] for r in report['Chi tieu'].iter_rows(min_row=2,values_only=True)}['[43]']==3500000
    assert 'CHI-TIEU-NOI-BO' in d.value.suggested_filename
    page.locator('#guided-template').set_input_files(blank)
    with page.expect_download() as d: exp.click()
    file=BytesIO(d.value.path().read_bytes())
    assert d.value.suggested_filename=='01-GTGT-TT80-2025-03-BAN-DOI-CHIEU.xlsx'
    wb=load_workbook(file)
    orig=load_workbook(blank)
    assert wb.sheetnames==orig.sheetnames
    a,b=wb['Tờ khai'],orig['Tờ khai']
    assert {k:a[k].value for k in native}==native
    assert all(a[k].data_type=='n' and a[k].style_id==b[k].style_id for k in native)
    assert all(a[k].value==b[k].value and a[k].data_type=='f' for k in ['L37','J45','L45','J50','L50','L51','L57','L59','L60','L62'])
    with ZipFile(file) as target, ZipFile(blank) as source:
        assert set(target.namelist())-set(source.namelist())==set()
        names=[n for n in source.namelist() if not n.endswith('/')]
        assert set(target.namelist())==set(names)
        assert [n for n in names if target.read(n)!=source.read(n)]==['xl/worksheets/sheet1.xml']
    assert wb.calculation.fullCalcOnLoad and wb.calculation.forceFullCalc
    print("March: 13 actual input cells, 10 formula expressions and styles retained, all other ZIP parts byte-identical.")
    # Different workbooks cannot pass the existing fingerprint guard.
    page.locator('#guided-template').set_input_files({'name':'changed.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':blank.read_bytes()+b'x'})
    exp.click();expect(page.locator('#guided-export-status')).to_contain_text('không trùng')
    select.select_option('2025-Q1');expect(field('22')).to_have_value('');expect(field('scope')).not_to_be_checked()
    expect(cell('43')).to_have_text('—');expect(exp).to_be_disabled()
    for k,v in values.items(): field(k).fill(v)
    field('scope').check();field('base8').fill('50000000');field('tax8').fill('4000000')
    expect(exp).to_be_disabled();expect(cell('33')).to_have_text('—')
    field('annexBase').fill('50000000');field('annexCut').fill('999999');field('reduced').check()
    expect(status).to_contain_text('lệch Phụ lục IV');expect(cell('33')).to_have_text('—')
    field('annexCut').fill('1000000');expect(cell('32')).to_have_text('80.000.000')
    expect(cell('33')).to_have_text('7.000.000');expect(cell('34')).to_have_text('120.000.000')
    expect(cell('40')).to_have_text('500.000');expect(exp).to_be_disabled();expect(simple).to_be_disabled()
    # Period choice remains explicit; tax box cleared must never leave prior total.
    field('25').fill('');expect(cell('40')).to_have_text('—');expect(exp).to_be_disabled()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors and all(r.startswith(base+'/') for r in requests), (errors,requests)
    print("Q1: 5/8/10, wrong Annex hold, 500k due on corrected preview only, cleared input invalidates result; 390px, no external requests or JS errors.")
    chrome.close()
s.shutdown()
