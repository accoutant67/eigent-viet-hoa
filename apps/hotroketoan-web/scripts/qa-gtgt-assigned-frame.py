"""Run against exact candidate in Chromium. All values are fictional."""
from argparse import ArgumentParser
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from zipfile import ZipFile
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect
import hashlib,re
from io import BytesIO
p=ArgumentParser()
p.add_argument('dist',type=Path);p.add_argument('chrome',type=Path);p.add_argument('--sample',type=Path)
a=p.parse_args()
root=a.dist.resolve()
asset='/htkk-templates/01-gtgt-tt80-842-283-q1-2025.xlsx'
blank=root/asset[1:]
assert hashlib.sha256(blank.read_bytes()).hexdigest()=='8ee417250cab8a8bd97d0e4bc9e24213fecbf0ef618270a586d02ec99094913f'
src=load_workbook(blank)
assert len(src.sheetnames)==11
assert src['Header']['V24'].value in ('842',842) and src['Header']['V22'].value=='5.8.6'
assert all(src['Header'][x].value is None for x in ['C2','D2','L2','C3','C4','C7','C9','V47','V48'])
with ZipFile(blank) as z:
    assert not [n for n in z.namelist() if n.startswith(('docProps/','xl/externalLinks/','customXml/','xl/embeddings/')) or n.endswith('.bin')]
    assert not [n for n in z.namelist() if n.endswith('.rels') and b'TargetMode="External"' in z.read(n)]
    assert b'@' not in b''.join(v.value.encode() for sh in src for row in sh for v in row
                                if v.data_type=='s' and v.value and re.search(r'\S+@\S+\.\S+',v.value))
inputs={'22':'1000000','23':'60000000','24':'6000000','23a':'0','24a':'0','25':'6000000','26':'0','29':'0','30':'0','31':'0','base8':'0','tax8':'0','base10':'100000000','tax10':'10000000','32a':'0'}
expected={'P37':1000000,'J40':60000000,'L40':6000000,'J41':0,'L41':0,'L42':6000000,'J44':0,'J46':0,'J47':0,'L47':0,'J48':100000000,'L48':10000000,'J49':0}
cache={'L37':1000000,'J45':100000000,'L45':10000000,'J50':100000000,'L50':10000000,'L51':4000000,'L57':3000000,'L59':3000000,'L60':0,'L62':0,'G8':'Quý 1 năm 2025'}
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
try:
 with sync_playwright() as api:
    browser=api.chromium.launch(executable_path=str(a.chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    requests=[];errors=[]
    page.on('request',lambda r:requests.append((r.method,r.url)))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/lap-to-khai.html')
    def g(k):return page.locator('#guided-'+k)
    def f(k):return page.locator(f'#guided-form input[name="{k}"]')
    def write():
        for k,v in inputs.items():f(k).fill(v)
        f('scope').check()
    assert g('template').is_hidden()
    expect(g('export')).to_be_disabled()
    g('period').select_option('2025-Q1');write()
    assert g('template').is_hidden()
    expect(g('value-40')).to_have_text('3.000.000')
    assert not any(asset in url for _,url in requests)
    with page.expect_download() as d:g('export').click()
    path=d.value.path()
    if a.sample:a.sample.write_bytes(path.read_bytes())
    raw=load_workbook(BytesIO(path.read_bytes()),data_only=False)
    data=load_workbook(BytesIO(path.read_bytes()),data_only=True)
    form=raw['Tờ khai']
    assert data.sheetnames==src.sheetnames
    assert {k:form[k].value for k in expected}==expected
    assert all(form[k].style_id==src['Tờ khai'][k].style_id for k in expected)
    assert {k:data['Tờ khai'][k].value for k in cache}==cache
    assert all(form[k].value==src['Tờ khai'][k].value for k in cache)
    assert data['Header']['V47'].value=='1' and data['Header']['V48'].value=='2025'
    assert not data['Header']['C3'].value and not data['Header']['C2'].value
    with ZipFile(path) as b,ZipFile(blank) as orig:
        assert set(b.namelist())==set(orig.namelist())
        assert sorted(n for n in b.namelist() if b.read(n)!=orig.read(n))==['xl/worksheets/sheet1.xml','xl/worksheets/sheet11.xml']
    f('25').fill('');expect(g('export')).to_be_disabled()
    f('25').fill('6000000')
    f('base8').fill('50000000');f('tax8').fill('4000000')
    f('annexBase').fill('50000000');f('annexCut').fill('1000000');f('reduced').check()
    expect(g('value-33')).to_have_text('14.000.000');expect(g('export')).to_be_disabled()
    g('period').select_option('2025-03');write()
    expect(g('template')).to_be_visible();expect(g('export')).to_be_disabled()
    expect(g('value-40')).to_have_text('3.000.000')
    g('template').set_input_files(blank)
    with page.expect_download() as d:g('export').click()
    assert load_workbook(BytesIO(d.value.path().read_bytes()))['Tờ khai']['J48'].value==100000000
    g('period').select_option('2025-Q1');write()
    page.route('**'+asset,lambda r:r.fulfill(status=200,body=blank.read_bytes()+b'changed'))
    g('export').click()
    expect(g('export-status')).to_contain_text('không trùng')
    page.unroute('**'+asset)
    page.route('**'+asset,lambda r:r.fulfill(status=404,body='missing'))
    g('export').click()
    expect(g('export-status')).to_contain_text('Chưa xuất tờ khai')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert all(m=='GET' and u.startswith(base+'/') for m,u in requests), requests
    assert not errors, errors
    print('8 Chrome checks: exact quarter form and numeric readback, original formulas, missing value, 8% gate, old month using hand-selected exact form, wrong digest, 404, no external or write requests.')
    browser.close()
finally:
 server.shutdown()
