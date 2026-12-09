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
 '1':{'U48','U49','U50','U51','U52','U70','U71','U72','I10','U60','U61','U62','U73','U74','U75'},
 '2':{'AW24','AW3','AY24','AY3','D24','E24','M24','AG24','M26','AG26'},
 '3':{'AG24','AH24','AG5','AH5','AM24','AN24','AM5','AN5','D24','E24','I24','K24','T24','K26','T26','AK24','AL24','AO24','AP24','AK5','AL5','AO5','AP5'},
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
    expect(g('demo')).to_have_count(0)
    expect(g('flatType')).to_have_value('')
    for key,value in (('residentIncome','30000000'),('residentTax','1200000'),('nonresidentIncome','8000000'),('nonresidentTax','1600000')):
        expect(g(key)).to_have_value('')
        g(key).fill(value)
    g('run').click()
    expect(g('status')).to_contain_text('Xác nhận nhóm')
    expect(g('choice')).to_be_disabled()
    g('flatType').select_option('nonresident')
    expect(g('nonresidentTax')).to_have_value('')
    g('nonresidentTax').fill('1600000')
    g('run').click();g('choice').click();g('xlsx').click()
    expect(g('error')).to_contain_text('Mẫu không trùng')
    g('cancel').click()
    g('template').set_input_files(blank)
    cases=[
        ('30000000','1200000','1600000',(2,1,2,1,1,38000000,30000000,8000000,38000000,30000000,8000000,2800000,1200000,1600000)),
        ('30000010','0','1600000',(2,1,1,0,1,38000010,30000010,8000000,8000000,0,8000000,1600000,0,1600000)),
        ('30000000','1200000','0',(2,1,1,1,0,38000000,30000000,8000000,30000000,30000000,0,1200000,1200000,0)),
        ('30000000','0','0',(2,1,0,0,0,38000000,30000000,8000000,0,0,0,0,0,0)),
    ]
    cases=[('nonresident','8000000',*x) for x in cases]+[
        ('resident','8000000','30000000','1200000','800000',(2,1,2,2,0,38000000,38000000,0,38000000,38000000,0,2000000,2000000,0)),
        ('resident','8500000','30000000','1200000','850000',(2,1,2,2,0,38500000,38500000,0,38500000,38500000,0,2050000,2050000,0)),
        ('resident','8200030','31000011','1100003','820003',(2,1,2,2,0,39200041,39200041,0,39200041,39200041,0,1920006,1920006,0)),
        ('nonresident','8200030','31000011','1100003','820003',(2,1,2,1,1,39200041,31000011,8200030,39200041,31000011,8200030,1920006,1100003,820003)),
    ]
    for mode,amount,resident,tax,other,expected in cases:
        g('flatType').select_option(mode);g('nonresidentIncome').fill(amount)
        g('residentIncome').fill(resident);g('residentTax').fill(tax);g('nonresidentTax').fill(other)
        g('run').click()
        expect(g('totals')).to_contain_text(f'{expected[2]} người')
        g('choice').click()
        expect(g('dialog').get_by_role('button',name='XML (chưa xác minh)')).to_be_disabled()
        try:
            with page.expect_download(timeout=5000) as event:g('xlsx').click()
        except Exception as exc:
            raise AssertionError(f"Không tải: {g('error').text_content(timeout=2000)}") from exc
        assert event.value.suggested_filename.endswith('KHONG-NOP.xlsx')
        blob=event.value.path().read_bytes()
        w=load_workbook(BytesIO(blob));v=load_workbook(BytesIO(blob),data_only=True)
        t=v['Tờ khai']
        assert tuple(t[f'U{k}'].value for k in (48,49,50,51,52,60,61,62,70,71,72,73,74,75))==expected
        a1=v['05-1__BK-TNCN'];a2=v['05-2__BK-TNCN']
        assert (a1['E24'].value,a1['M24'].value,a1['AG24'].value)==('0000000091',int(resident),int(tax))
        assert (a2['E24'].value,a2['I24'].value,a2['K24'].value,a2['T24'].value)==('0000000092','X' if mode=='nonresident' else None,int(amount),int(other))
        assert (a1['AW24'].value,a1['AW3'].value,a1['AY24'].value,a1['AY3'].value)==(int(int(tax)>0),int(int(tax)>0),int(resident)*int(int(tax)>0),int(resident)*int(int(tax)>0))
        assert (a2['AG24'].value,a2['AG5'].value,a2['AN24'].value,a2['AN5'].value)==(expected[4],expected[4],expected[10],expected[10])
        if mode=='resident':
            assert tuple(a2[f'{col}{r}'].value for col,r in [('AH',24),('AH',5),('AK',5),('AM',5),('AO',5)])==(1,1,int(amount),int(amount),int(other))
            assert tuple(a2[f'{col}5'].value for col in ('AG','AL','AN','AP'))==(0,0,0,0)
        # Out-of-scope calculations must not be cached as zero.
        assert all(t[f'U{n}'].value is None for n in (53,59,63,64))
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
                    slots=exact[k]-({'I24'} if mode=='resident' and k=='3' else set())
                    assert content(x.read(i),slots)==content(y.read(i),slots)
                else:assert x.read(i)==y.read(i)
        print(expected)
    g('residentTax').fill('');g('run').click()
    expect(g('status')).to_contain_text('Điền đủ')
    expect(g('choice')).to_be_disabled()
    g('flatType').select_option('resident');g('residentTax').fill('1200000');g('nonresidentTax').fill('0');g('run').click()
    expect(g('status')).to_contain_text('chưa xác nhận trường hợp 0')
    expect(g('choice')).to_be_disabled()
    g('nonresidentTax').fill('850000');g('run').click();g('choice').click()
    g('cancel').click();g('flatType').select_option('')
    expect(g('choice')).to_be_disabled()
    expect(g('nonresidentTax')).to_have_value('')
    g('nonresidentTax').fill('850000');g('run').click()
    expect(g('status')).to_contain_text('Xác nhận nhóm')
    expect(g('choice')).to_be_disabled()
    assert not outside and not errors,(outside,errors)
    b.close()
