"""Read back the actual XLSX downloaded after two fake files pass."""
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

url,browser=sys.argv[1:]
ahead=['don_vi','nam','nguon','ma_ts','nguyen_gia_dau','hao_mon_dau','nguyen_gia_tang','nguyen_gia_giam','khau_hao_nam','hao_mon_giam']
bhead=['don_vi','nam','nguon','ma_ts','nguyen_gia_cuoi','hao_mon_cuoi']
a0=['D1','2025','TS','A01',100,30,40,20,15,8]
a1=['D1','2025','TS','A02',200,100,0,50,25,30]
b0=['D1','2025','SO','A01',120,37]
b1=['D1','2025','SO','A02',150,95]
def data(head,*rows):
    w=Workbook()
    for row in (head,*rows): w.active.append(row)
    f=BytesIO()
    w.save(f)
    return f.getvalue()

with sync_playwright() as p, TemporaryDirectory() as d:
    tmp=Path(d)
    b=p.chromium.launch(executable_path=browser,args=['--no-sandbox','--single-process','--disable-gpu'])
    tab=b.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    errors,foreign=[],[]
    tab.on('pageerror',lambda e: errors.append(str(e)))
    tab.on('request',lambda r: foreign.append(r.url) if not r.url.startswith(url+'/') else None)
    tab.goto(url+'/bctc.html')
    tab.get_by_role('link',name='Đối chiếu nguyên giá và hao mòn cuối năm theo từng tài sản').click()
    g=lambda k:tab.locator('#asset-'+k)
    def choose(k,head,*rows):
        file=tmp/(k+'-'+str(len(list(tmp.iterdir())))+'.xlsx')
        file.write_bytes(data(head,*rows))
        g(k).set_input_files(file)
        return file
    def run():
        g('confirm').check()
        g('run').click()
    g('company').fill('D1')
    g('year').fill('2025')
    choose('register',ahead,a0,a1)
    original=choose('ledger',bhead,b0,b1)
    run()
    expect(g('status')).to_contain_text('Khớp 2')
    with tab.expect_download() as download:
        g('export').click()
    assert download.value.suggested_filename.endswith('.xlsx')
    w=load_workbook(BytesIO(download.value.path().read_bytes()),data_only=True)
    assert [x.value for x in w['Tong doi chieu'][2]]==['TS',270,132,138]
    assert [x.value for x in w['Tong doi chieu'][3]]==['SO',270,132,138]
    assert [x.value for x in w['Chi tiet'][2]]==['A01',2,2,120,37,83,120,37,83,'Khớp']
    assert [x.value for x in w['Chi tiet'][3]]==['A02',3,3,150,95,55,150,95,55,'Khớp']
    original.write_bytes(data(bhead,b0[:4]+[121,37],b1[:4]+[149,95]))
    g('export').click()
    expect(g('status')).to_contain_text('Không tải:')
    expect(g('export')).to_be_disabled()
    choose('ledger',bhead,b0[:4]+[121,37],b1[:4]+[149,95])
    expect(g('export')).to_be_disabled()
    run()
    expect(g('status')).to_contain_text('2 mã thiếu hoặc lệch')
    expect(g('summary')).to_contain_text('Sổ cuối năm: 270 / 132 / 138')
    expect(g('export')).to_be_disabled()
    choose('ledger',bhead,b0)
    run()
    expect(g('status')).to_contain_text('1 mã thiếu hoặc lệch')
    choose('ledger',bhead,b0[:4]+['=120',37],b1)
    run()
    expect(g('status')).to_contain_text('Tệp có ô công thức')
    expect(g('export')).to_be_disabled()
    assert not errors and not foreign,(errors,foreign)
    print('2-assets exact XLSX totals and lines; equal-sum ±1 and missing/formula all blocked')
    b.close()
