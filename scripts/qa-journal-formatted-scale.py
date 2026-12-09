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
def accounts(scaled=False):
    w=Workbook();s=w.active
    s.append(['tai_khoan','du_no_dau','du_co_dau'])
    for row in [('112',1000000,0),('411',0,1000000),('156',0,0),('1331',0,0),('331',0,0)]:
        s.append(row)
    if scaled:s['B2'].number_format='#,##0,'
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
    if mode=='preheader':s['H4']=1000
    if mode=='unbalanced':
        s['I12']=219999;s['I15']=439999
    if mode=='footer':s['H15']=440001
    if mode=='ref':
        s['B10']=7;s['B10'].number_format='0000'
    if mode=='bankstyle':
        s['H10'].number_format='"USD "0'
    if mode=='outside':
        s['A13']='10/04/2025'
    if mode=='reappears':
        s.append([date(2025,3,15),'0007',date(2025,3,1),'Lặp',None,6,'156',200000,None])
    if mode=='broken_continuation':
        s['B11']='DIFFERENT'
    if mode=='scaled-native':s['H10'].number_format='#,##0,'
    if mode=='scaled-footer':s['I15'].number_format='#,##0,'
    if mode=='grouped':s['H10'].number_format='#,##0'
    return native(w,'nkc-s03a.xlsx')
def normalized(mode):
    w=Workbook();s=w.active;s.append(['ngay','chung_tu','dong','tai_khoan_no','tai_khoan_co','so_tien'])
    s.append(['2025-03-01','CT-1','1','156','331',200000])
    if mode=='scaled-normalized':s['F2'].number_format='0.0,,'
    if mode=='literal-comma':s['F2'].number_format='0","'
    return native(w,'old-normalized.xlsx')

s=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=Path(sys.argv[2]).resolve()))
Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_port}'
with sync_playwright() as p:
    chrome=p.chromium.launch(executable_path=str(Path(sys.argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=chrome.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    requests=[];page.on('request',lambda r:requests.append(r.url))
    page.goto(base+'/journal.html')
    page.locator('#jour-period').fill('2025-03')
    page.locator('#jour-accounts').set_input_files(accounts())
    file=page.locator('#jour-posts');button=page.locator('#jour-run');status=page.locator('#jour-status');out=page.locator('#jour-export')
    old='--baseline' in sys.argv
    for mode,where in [('scaled-native','H10'),('scaled-footer','I15'),('scaled-normalized','F2'),('scaled-opening','B2'),('grouped',None),('literal-comma',None)]:
        normalized_mode=mode in ('scaled-normalized','scaled-opening','literal-comma')
        page.locator('#jour-accounts').set_input_files(accounts(mode=='scaled-opening'))
        file.set_input_files(normalized(mode) if normalized_mode else postings(mode))
        expect(out).to_be_disabled();button.click()
        if where and not old:
            expect(status).to_contain_text('ô Excel '+where,timeout=8000)
            expect(status).to_contain_text('định dạng hiển thị theo nghìn/triệu')
            expect(out).to_be_disabled()
        else:
            expect(status).to_contain_text('Đã đối chiếu',timeout=8000)
            with page.expect_download() as ev:out.click()
            with BytesIO(ev.value.path().read_bytes()) as buf:
                book=load_workbook(buf)
                grid=list(book['Can doi'].values)
                expected=200000 if normalized_mode else 440000
                assert grid[-1][3:5]==(expected,expected)
                assert book['Can doi']['D2'].border.bottom.style=='thin'
                if not normalized_mode:
                    assert list(book['Dong nguon S03a'].values)[1][4]=='0007'
                book.close()
        print(mode,where,'accepted raw' if old or not where else 'blocked',flush=True)
    assert not errors and all(r.startswith(base+'/') for r in requests),(errors,requests)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    chrome.close()
s.shutdown()
