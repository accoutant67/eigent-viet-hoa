"""Actual XLSX → browser → result readback with synthetic payroll months only."""
from io import BytesIO
from pathlib import Path
import os,sys
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

w=Workbook(); w.remove(w.active)
A,B='000000000001','000000000002'
def sheet(month,rows):
    s=w.create_sheet('CÔNG & LƯƠNG T'+month)
    s.append(['STT','Họ tên']);s.append(['','','SỐ CCCD','Thực lãnh'])
    for i,(name,id,net) in enumerate(rows,1):s.append([i,name,id,net])
    return s
sheet('01',[('Người giả A',A,1000000),('Người giả B',B,1750000)])
sheet('03',[('Người giả A',A,1500000),('Người giả C',123456789012,9)])
sheet('04',[])
sheet('05',[('Người giả B',B,45000)])['D3'].number_format='yyyy-mm-dd'
summary=w.create_sheet('TỔNG LƯƠNG 2024')
summary.append(['STT','Họ tên']);summary.append(['','','SỐ CCCD','Thực lãnh']);summary.append([1,'Người giả A',A,999999999])
buf=BytesIO();w.save(buf)
def frame(amendment,year=2025):
    b=Workbook();h=b.active;h.title='Header';h['V48']=year;h['V29']=amendment
    b.create_sheet('Tờ khai điều chỉnh')
    s=b.create_sheet('05-1__BK-TNCN')
    for c,v in {'M22':'[12]','AA22':'[19]','AG22':'[22]'}.items():s[c]=v
    b.create_sheet('05-2__BK-TNCN');b.create_sheet('05-3__BK-TNCN')
    f=BytesIO();b.save(f)
    return {'name':'KHUNG-GIA.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':f.getvalue()}
origin=sys.argv[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-gpu','--single-process'])
    page=browser.new_page(viewport={'width':390,'height':820},accept_downloads=True)
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin+'/tncn.html')
    page.get_by_role('link',name='Soát phạm vi tháng của nguồn lương 2025 (bản kiểm nội bộ)').click()
    g=lambda s:page.locator('#qtt-'+s)
    g('payroll').set_input_files({'name':'LUONG-GIA-2025.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf.getvalue()})
    g('run').click()
    expect(g('status')).to_contain_text('Cần xác nhận')
    expect(g('save')).to_be_disabled()
    g('year').check();g('run').click()
    expect(g('status')).to_contain_text('4/12 sheet tháng · 2 CCCD · 2 dòng cần rà')
    expect(g('status')).to_contain_text('Chưa thấy sheet: T02')
    expect(g('status')).to_contain_text('Có sheet nhưng không thấy dòng: T04')
    with page.expect_download() as d:g('save').click()
    assert d.value.suggested_filename.endswith('KHONG-NOP.xlsx')
    out=load_workbook(BytesIO(Path(d.value.path()).read_bytes()),data_only=True)
    s=out['Tong hop soat xet']
    assert [s[c].value for c in ('B2','E2','F2','G2','I2','J2')]==[A,2500000,None,None,'2025-01, 2025-03','2025-04, 2025-05']
    assert [s[c].value for c in ('B3','E3','K3')]==[B,None,'2025-05']
    assert s['B2'].data_type=='s' and s['E2'].data_type=='n'
    book={r[0]:r[1:] for r in list(out['Pham vi thang'].values)[1:]}
    assert len(book)==12 and book['2025-02'][0] is None and book['2025-04'][1]=='Có sheet, không thấy dòng'
    assert book['2025-03'][2:]==(2,1) and book['2025-05'][2:]==(1,1)
    trace=list(out['Dong nguon'].values)[1:]
    assert any('Ô D3' in (r[-1] or '') and 'ngày/giờ' in (r[-1] or '') for r in trace)
    assert any('Ô C4' in (r[-1] or '') and 'Văn bản' in (r[-1] or '') for r in trace)
    assert all('TỔNG LƯƠNG' not in r[0] for r in trace)
    for n,year in [(0,2025),(2,2025),(1,2024)]:
        g('frame').set_input_files(frame(n,year))
        expect(g('save')).to_be_disabled()
        g('run').click()
        expect(g('status')).to_contain_text('chỉ cho kỳ 2025, bổ sung lần 1')
        expect(g('save')).to_be_disabled()
    g('frame').set_input_files(frame(1));g('run').click()
    expect(g('status')).to_contain_text('Đã nhận diện mẫu 2025, bổ sung lần 1')
    expect(g('status')).to_contain_text('chưa ghi tờ khai hay xuất XML')
    with page.expect_download() as d:g('save').click()
    assert d.value.suggested_filename.endswith('KHONG-NOP.xlsx')
    w1=load_workbook(BytesIO(Path(d.value.path()).read_bytes()),data_only=True)
    assert w1.sheetnames==out.sheetnames and 'Header' not in w1.sheetnames
    assert w1['Tong hop soat xet']['F2'].value is None and w1['Tong hop soat xet']['G2'].value is None
    g('year').uncheck()
    expect(g('save')).to_be_disabled()
    assert not errors,errors
    browser.close()
print('PASS: scope gate, missing/empty/held month separation, text CCCD, date exclusion, synthetic totals, wrong amendment/year and stale output blocked, actual XLSX review readback')
