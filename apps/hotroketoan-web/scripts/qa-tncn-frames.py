"""Synthetic browser regression: workbook download, reopen, input, results and source trace."""
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect
from io import BytesIO
import os,sys
target=sys.argv[1]
base=sys.argv[2] if len(sys.argv)>2 else ''
def take(page,button):
    with page.expect_download(timeout=3500) as event:
        page.locator(button).click()
    return load_workbook(BytesIO(event.value.path().read_bytes()))
def attempt(page,book):
    f=BytesIO();book.save(f)
    page.locator('#tncn-file').set_input_files(dict(name='nguon-luong-thu.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=f.getvalue()))
    page.locator('#tncn-run').click()
    expect(page.locator('#tncn-trace')).to_be_enabled()
def proof(page,url,legacy):
    page.goto(url+'/tncn.html')
    page.locator('#tncn-year').fill('2025')
    template=take(page,'#tncn-template')
    s=template['KetQua']
    if legacy:
        assert s.max_row==1 and s['A1'].border.bottom.style is None
    else:
        assert s.max_row==25 and s.freeze_panes=='A2'
        for cell in ('A1','A2','B2','G25'): assert s[cell].border.bottom.style=='thin',cell
        assert s['B2'].number_format=='@' and s['D25'].number_format=='@'
        assert all(c.value is None for row in s.iter_rows(min_row=2) for c in row)
    rows=[['2025-01','000000000013','Người thử','0001',10000000,500000,9000000],['2025-02','000000000013','Người thử','0002',12000000,650000,None]]
    for i,row in enumerate(rows, start=2):
        for j,v in enumerate(row, start=1):s.cell(i,j,v)
    s['E2'].number_format='[$VND-42A]#,##0'
    attempt(page,template)
    result=take(page,'#tncn-download')['KetQua']
    trace=take(page,'#tncn-trace')['KetQua']
    assert [result[f'{c}2'].value for c in 'BDEFGHI']==['000000000013',22000000,1150000,None,2,2,0]
    assert result['B2'].data_type=='s' and result['D2'].data_type=='n'
    assert trace['F2'].value=='0001' and trace['J3'].value=='DA_CONG'
    if not legacy:
        assert result.freeze_panes==trace.freeze_panes=='A2'
        assert result.auto_filter.ref=='A1:J2' and trace.auto_filter.ref=='A1:L3'
        assert result['F2'].border.bottom.style=='thin' and trace['L3'].border.bottom.style=='thin'
    for fmt in ('[$USD-409]#,##0','#,##0" EUR"','[$¥-411]#,##0'):
        s['E2'].number_format=fmt
        attempt(page,template)
        result=take(page,'#tncn-download')['KetQua']
        trace=take(page,'#tncn-trace')['KetQua']
        if legacy:
            assert result['D2'].value==22000000 and trace['J2'].value=='DA_CONG'
        else:
            assert result['D2'].value==12000000 and result['E2'].value==650000 and result['I2'].value==1
            assert trace['J2'].value=='CAN_RA' and 'ô Excel E2' in trace['L2'].value and 'ngoại tệ' in trace['L2'].value
    if not legacy:
        s['E3'].number_format='[$USD-409]#,##0'
        attempt(page,template)
        expect(page.locator('#tncn-download')).to_be_disabled()
    print('Baseline: bare header and 3 foreign-currency formats wrongly counted in VND.' if legacy else 'Candidate: 24 empty framed rows, numeric summary/text IDs, framed trace; 3 non-VND variants held at E2, all-held cannot export summary.')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox'])
    p=b.new_page(accept_downloads=True,viewport={'width':390,'height':844})
    p.on('pageerror',lambda err:print('pageerror:',err))
    p.route('**/*',lambda r:r.continue_() if r.request.method=='GET' and any(r.request.url.startswith(u+'/') for u in [target,base] if u) else r.abort())
    if base:proof(p,base,True)
    proof(p,target,False)
    b.close()
