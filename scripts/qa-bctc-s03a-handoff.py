from datetime import date
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
import sys
from openpyxl import Workbook,load_workbook
from openpyxl.utils.datetime import CALENDAR_MAC_1904
from playwright.sync_api import sync_playwright,expect

root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
def native(w,name):
    b=BytesIO();w.save(b)
    return {'name':name,'mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':b.getvalue()}
def accounts():
    w=Workbook();s=w.active
    s.append(['tai_khoan','du_no_dau','du_co_dau'])
    for row in [('112',1000000,0),('411',0,1000000),('156',0,0),('1331',0,0),('331',0,0)]:
        s.append(row)
    return native(w,'tk.xlsx')
def postings(mode):
    w=Workbook();s=w.active;s.title='NKC'
    if mode=='mac1904':w.epoch=CALENDAR_MAC_1904
    s.append(['Đơn vị: GIẢ LẬP'])
    s.append(['Địa chỉ: GIẢ LẬP',None,None,None,None,None,'Mẫu số S03a-DNN'])
    s.append([None,None,'SỔ NHẬT KÝ CHUNG'])
    s.append([None,None,'Năm 2025'])
    s.append([None,None,None,None,None,None,'Đơn vị tính: VND' if mode!='units' else 'Đơn vị tính: USD'])
    s.append(['Ngày, tháng ghi sổ','Chứng từ',None,'Diễn giải','Đã ghi Sổ Cái','STT dòng','Số hiệu TK đối ứng','Số phát sinh',None])
    s.append([None,'Số hiệu','Ngày, tháng',None,None,None,None,'Nợ','Có'])
    s.append(['A','B','C','D','E','G','H',1,2])
    s.merge_cells('B6:C6');s.merge_cells('H6:I6')
    s.append([None,None,None,'Số trang trước chuyển sang',None,None,None,0,0])
    s.append([date(2025,3,3),'0007',date(2025,3,1),'Nhập hàng','X',1,'156',200000,None])
    s.append([None,None,None,'GTGT','X',2,1331,20000,0])
    s.append([None,None,None,None,'X',3,331,None,220000])
    s.append(['10/03/2025','0008','09/03/2025','Thanh toán',None,4,'331',220000,None])
    s.append([None,None,None,None,None,5,'112',None,220000])
    s.append([None,None,None,'Cộng chuyển sang trang sau','x','x','x',440000,440000])
    if mode=='header-hidden': s.row_dimensions[7].hidden=True
    if mode=='movement-hidden':
        for r in (13,14):s.row_dimensions[r].hidden=True
    if mode=='footer-hidden': s.row_dimensions[15].hidden=True
    if mode=='empty-hidden':
        s.row_dimensions[19].hidden=True
        s['A19'].number_format='yyyy-mm-dd'
    return native(w,'nkc-s03a.xlsx')

s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=Path(sys.argv[2]).resolve()))
Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_port}'
old='--baseline' in sys.argv
visibility_baseline='--visibility-baseline' in sys.argv
voucher_baseline='--voucher-baseline' in sys.argv
with sync_playwright() as p:
    chrome=p.chromium.launch(executable_path=str(Path(sys.argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=chrome.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/journal.html')
    page.locator('#jour-period').fill('2025-03')
    page.locator('#jour-accounts').set_input_files(accounts())
    page.locator('#jour-posts').set_input_files(postings('visible'))
    page.locator('#jour-run').click()
    with page.expect_download() as ev:
        page.locator('#jour-export').click()
    original=ev.value.path().read_bytes()
    original_book=load_workbook(BytesIO(original))
    assert original_book.sheetnames==['Can doi','Pham vi','Dong nguon S03a']
    assert original_book['Dong nguon S03a']['E2'].value=='0007'

    page.goto(base+'/bctc.html')
    b=lambda key:page.locator('#bctc-'+key)
    b('business').fill('Doanh nghiệp kiểm thử')
    b('period').fill('2025-03')
    mapping=Workbook();mapping.active.append(['tai_khoan','nhom','tinh_chat'])
    for tk,cat in [('112','TAI_SAN'),('1331','TAI_SAN'),('156','TAI_SAN'),('331','NO_PHAI_TRA'),('411','VON_CHU_SO_HUU')]:
        mapping.active.append([tk,cat,'THONG_THUONG'])
    b('mapping').set_input_files(native(mapping,'phan-loai.xlsx'))
    xlsx='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    hidden=['hidden-trace-row','hidden-scope-row','hidden-balance-row','hidden-amount-col','hidden-trace-sheet']
    voucher_cases=['voucher-split','voucher-merge','voucher-doc-date','voucher-order','voucher-ref-case']
    modes=voucher_cases if voucher_baseline else hidden if visibility_baseline else ['valid'] if old else ['valid','legacy','extra','no-trace','no-opening','scope-forged','different-amount','same-grand-different-account','duplicate-physical','wrong-month','wrong-format','empty-hidden']+hidden+voucher_cases
    for mode in modes:
        book=load_workbook(BytesIO(original))
        trace=book['Dong nguon S03a'];scope=book['Pham vi'];cal=book['Can doi']
        expected=None
        if mode=='hidden-trace-row': trace.row_dimensions[2].hidden=True;expected='dòng 2 có dữ liệu đang ẩn'
        if mode=='hidden-scope-row': scope.row_dimensions[5].hidden=True;expected='dòng 5 có dữ liệu đang ẩn'
        if mode=='hidden-balance-row': cal.row_dimensions[2].hidden=True;expected='dòng 2 có dữ liệu đang ẩn'
        if mode=='hidden-amount-col': trace.column_dimensions.group('J','M',hidden=True);expected='dữ liệu ở cột đang ẩn'
        if mode=='hidden-trace-sheet': trace.sheet_state='veryHidden';expected='sheet Dong nguon S03a đang ẩn'
        if mode=='empty-hidden':
            trace.row_dimensions[19].hidden=True
            trace.column_dimensions['S'].hidden=True
            trace['S19'].number_format='0'
        if mode=='voucher-split':
            trace['D4']=12;trace['E4']='0009';expected='Phát sinh Nợ/Có trong chứng từ 0007 chưa cân'
        if mode=='voucher-merge':
            trace['D5']=trace['D2'].value;trace['E5']=trace['E2'].value
            trace['D6']=trace['D2'].value;trace['E6']=trace['E2'].value
            for target in ('F','G'):
                trace[target+'5']=trace[target+'2'].value;trace[target+'6']=trace[target+'2'].value
            expected='Dòng nguồn S03a không khớp'
        if mode=='voucher-doc-date': trace['G3']='2025-03-02';expected='cùng chứng từ không nhất quán'
        if mode=='voucher-order': trace['H3']=trace['H2'].value;expected='Dòng nguồn S03a không khớp'
        if mode=='voucher-ref-case':
            trace['E2']='A0007';trace['E3']='a0007';trace['E4']='A0007';expected='cùng chứng từ không nhất quán'
        if visibility_baseline or voucher_baseline: expected=None
        if mode=='legacy': book.remove(trace);scope.delete_rows(5)
        if mode=='extra': book.create_sheet('Sheet thua');expected='đúng một sheet'
        if mode=='no-trace': book.remove(trace);expected='không đúng cấu trúc'
        if mode=='no-opening': scope['B3']='Không có; dư đầu và cuối để trống';expected='chưa có số dư đầu kỳ'
        if mode=='scope-forged': scope['B5']='S03a khác';expected='nhãn nguồn S03a'
        if mode=='different-amount': trace['K2']=199999;expected='Tài khoản 156'
        if mode=='same-grand-different-account': trace['I2']='1331';expected='Dòng nguồn S03a không khớp'
        if mode=='duplicate-physical': trace['C3']=trace['C2'].value;expected='Dòng nguồn S03a không khớp'
        if mode=='wrong-month': trace['F2']='2025-04-03';expected='Dòng nguồn S03a không khớp'
        if mode=='wrong-format': trace['A1']='Source';expected='Dòng nguồn S03a không khớp'
        b('source').set_input_files({'name':'can-doi.xlsx','mimeType':xlsx,'buffer':original} if mode=='valid' else native(book,'can-doi.xlsx'))
        expect(b('confirm')).not_to_be_checked()
        b('confirm').check()
        b('run').click()
        if old:
            expect(b('status')).to_contain_text('đúng một sheet',timeout=3500)
            expect(b('download')).to_be_disabled()
            print('OLD red: legitimate 3-sheet S03a rejected',flush=True)
            continue
        if expected:
            expect(b('status')).to_contain_text(expected,timeout=3500)
            expect(b('download')).to_be_disabled()
            print(mode,'blocked',flush=True)
            continue
        expect(b('status')).to_contain_text('Đã đối chiếu khớp',timeout=3500)
        with page.expect_download() as ev:
            b('download').click()
        with BytesIO(ev.value.path().read_bytes()) as buf:
            output=load_workbook(buf)
            sh=output['Soat xet']; pairs={row[0]:row[1:] for row in sh.values}
            assert pairs['Tài sản']==(1000000,1000000)
            assert pairs['Nợ phải trả']==(0,0)
            assert pairs['Vốn chủ sở hữu']==(1000000,1000000)
            assert pairs['Tài sản trừ nguồn vốn']==(0,0)
            assert pairs['Kỳ ghi trong tệp Kiểm nhật ký'][0]=='2025-03'
            assert ('Đối chiếu nguồn nhật ký' in pairs)==(mode!='legacy')
            assert sh['B2'].border.bottom.style=='thin'
            assert 'Chưa phải báo cáo nộp' in b('status').inner_text()
            output.close()
        print(mode,'OLD false pass' if visibility_baseline or voucher_baseline else 'reopened and checked',flush=True)
    assert not errors,errors
    chrome.close()
s.shutdown()
