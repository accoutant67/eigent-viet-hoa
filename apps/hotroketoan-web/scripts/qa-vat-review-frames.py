"""Download and round-trip VAT review files using local fictional workbooks."""
from io import BytesIO
import os,sys
from zipfile import ZipFile
from xml.etree import ElementTree as ET
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright,expect
target=sys.argv[1]
base=sys.argv[2] if len(sys.argv)>2 else ''
def take(page,button):
    with page.expect_download(timeout=5000) as e:page.locator('#vat-'+button).click()
    return e.value.path().read_bytes()
def file(b,name):
    return {'name':name+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':b}
def attempt(page,url,legacy):
    page.goto(url+'/vat.html')
    assert page.locator('#vat-sample').count()==0
    templates=[take(page,x) for x in ('template','template-sell','template-blank')]
    for b in templates:
        with ZipFile(BytesIO(b)) as z:assert z.testzip() is None
        s=load_workbook(BytesIO(b)).active
        if legacy:assert s.max_row==1 and s['A1'].border.bottom.style is None
        else:
            assert s.max_row==25 and s.freeze_panes=='A2'
            assert s['B2'].number_format=='@' and s['D25'].number_format=='@'
            assert all(c.value is None and c.border.bottom.style=='thin' for row in s.iter_rows(min_row=2) for c in row)
    page.locator('#vat-period').fill('2025-Q1')
    page.locator('#vat-ver').select_option('TT80')
    page.locator('#vat-mst').fill('0000000001')
    page.locator('#vat-opening').fill('0')
    page.locator('#vat-deduct').fill('0')
    page.locator('#vat-scope').check()
    t=load_workbook(BytesIO(templates[1]))
    for i,row in enumerate((['2025-01-05','0007','QA','0000000001','0000000002','NORMAL',2000000,100000,2100000,'30','31'],
                            ['2025-02-05','0008','QA','0000000001','0000000003','NORMAL',10000000,1000000,11000000,'32','33']),2):
        for j,v in enumerate(row,1):t.active.cell(i,j).value=v
    s=BytesIO();t.save(s)
    page.locator('#vat-file-buy').set_input_files(file(templates[0],'Mua'))
    page.locator('#vat-file-sell').set_input_files(file(s.getvalue(),'Bán'))
    page.locator('#vat-run').click()
    expect(page.locator('#vat-approve')).to_be_enabled()
    page.locator('#vat-approve').check()
    x=take(page,'export-xlsx')
    w=load_workbook(BytesIO(x))
    assert w.sheetnames==['ChiTieu','Mua vào','Bán ra','PhamVi']
    assert w['Bán ra']['B2'].value=='0007' and w['Bán ra']['B2'].data_type=='s'
    assert w['Bán ra']['G2'].value==2000000 and w['Bán ra']['G2'].data_type=='n'
    k={str(r[0]):r[2] for r in list(w['ChiTieu'].values)[1:]}
    assert k['31']==100000 and k['33']==1000000 and k['35']==1100000
    if not legacy:
        assert w['ChiTieu'].freeze_panes=='A2' and w['ChiTieu'].auto_filter.ref
        assert w['Mua vào']['A2'].value is None and w['Mua vào']['K2'].border.bottom.style=='thin'
        assert w['Bán ra'].auto_filter.ref=='A1:L3' and w['Bán ra']['B3'].number_format=='@'
        assert w['PhamVi']['B3'].alignment.wrap_text
    direct=take(page,'export')
    page.locator('#vat-file-convert').set_input_files(file(x,'BangKe'))
    converted=take(page,'convert')
    assert direct==converted
    assert ET.fromstring(direct).tag=='{urn:skill-ke-toan:vat-review:v1}SoatXetGTGT'
    print('Baseline downloaded and reconverted: 3 header-only templates; total VAT 1,100,000.' if legacy else 'Framed 3 templates and all 4 sheets incl empty Buy; VND numeric, IDs text, sum 1,100,000; internal XML round-trip byte-exact.')
    return direct
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    p.on('pageerror',lambda e:print('pageerror',e))
    p.route('**/*',lambda r:r.continue_() if r.request.method=='GET' and any(r.request.url.startswith(x+'/') for x in [base,target] if x) else r.abort())
    old=attempt(p,base,True) if base else None
    candidate=attempt(p,target,False)
    if old is not None:assert old==candidate
    browser.close()
