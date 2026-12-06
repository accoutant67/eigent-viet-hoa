"""Reopen backend-free browser outputs, compare exactly four changed XML sheets."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
from zipfile import ZipFile
from lxml import etree
from openpyxl import load_workbook
from playwright.sync_api import expect,sync_playwright
url,blank,chrome=sys.argv[1:]
src=Path(blank).read_bytes()
assert sha256(src).hexdigest()=='4387bed3977dfd8a1b2ee59e1c0ffabd64c498cbe261248b0824e09f5255c494'
orig=load_workbook(BytesIO(src))
exact={
 '1':{'I10','U60','U61','U62','U73','U74','U75'},
 '2':{'D24','E24','M24','AG24','M26','AG26'},
 '3':{'D24','E24','I24','K24','T24','K26','T26','AK24','AL24','AO24','AP24','AK5','AL5','AO5','AP5'},
 '7':{'C3','V48'},
}
def content(data,allowed):
    d=etree.fromstring(data)
    for node in d.findall('.//{*}c'):
        if node.get('r') in allowed: node.getparent().remove(node)
    return etree.tostring(d,method='c14n')
with sync_playwright() as p,TemporaryDirectory() as d:
    b=p.chromium.launch(executable_path=chrome,args=['--no-sandbox','--single-process','--disable-gpu'])
    page=b.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    outside,errors=[],[]
    page.on('request',lambda r: outside.append(r.url) if not r.url.startswith(url+'/') else None)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url+'/tncn.html')
    page.get_by_role('link',name='Thử điền 05/QTT 2025 vào bộ khung Excel TT80').click()
    g=lambda k:page.locator('#qf-'+k)
    bad=Path(d)/'wrong.xlsx';bad.write_bytes(src+b'X')
    g('template').set_input_files(bad)
    g('demo').click();g('run').click();g('choice').click();g('xlsx').click()
    expect(g('error')).to_contain_text('Mẫu không trùng')
    g('cancel').click()
    g('template').set_input_files(blank)
    for resident,tax,expected in [('30000000','1200000',(38000000,30000000,8000000,2800000,1200000,1600000)),
                                  ('30000010','0',(38000010,30000010,8000000,1600000,0,1600000))]:
        g('residentIncome').fill(resident);g('residentTax').fill(tax);g('run').click();g('choice').click()
        expect(g('dialog').get_by_role('button',name='XML (chưa xác minh)')).to_be_disabled()
        with page.expect_download() as event:g('xlsx').click()
        assert event.value.suggested_filename.endswith('KHONG-NOP.xlsx')
        blob=event.value.path().read_bytes()
        w=load_workbook(BytesIO(blob));v=load_workbook(BytesIO(blob),data_only=True)
        t=v['Tờ khai']
        assert tuple(t[f'U{k}'].value for k in (60,61,62,73,74,75))==expected
        a1=v['05-1__BK-TNCN'];a2=v['05-2__BK-TNCN']
        assert (a1['E24'].value,a1['M24'].value,a1['AG24'].value)==('0000000091',int(resident),int(tax))
        assert (a2['E24'].value,a2['I24'].value,a2['K24'].value,a2['T24'].value)==('0000000092','X',8000000,1600000)
        assert (v['Header']['V48'].value,t['I10'].value)==(2025,'GIA LAP - KHONG NOP')
        assert v['Header']['V29'].value is None
        for i,slots in exact.items():
            j=int(i)-1
            for k in slots:
                assert w.worksheets[j][k].style_id==orig.worksheets[j][k].style_id
                if orig.worksheets[j][k].data_type=='f':
                    assert w.worksheets[j][k].value==orig.worksheets[j][k].value
        with ZipFile(BytesIO(src)) as x,ZipFile(BytesIO(blob)) as y:
            assert set(x.namelist())==set(y.namelist())
            for i in x.namelist():
                k=i.removeprefix('xl/worksheets/sheet').removesuffix('.xml')
                if k in exact:
                    assert content(x.read(i),exact[k])==content(y.read(i),exact[k])
                else:assert x.read(i)==y.read(i)
        print(expected)
    g('residentTax').fill('');g('run').click()
    expect(g('status')).to_contain_text('Điền đủ')
    expect(g('choice')).to_be_disabled()
    assert not outside and not errors,(outside,errors)
    b.close()
