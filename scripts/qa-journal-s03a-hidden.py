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

s=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=Path(sys.argv[2]).resolve()))
Thread(target=s.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{s.server_port}'
old='--baseline' in sys.argv
with sync_playwright() as p:
    chrome=p.chromium.launch(executable_path=str(Path(sys.argv[1]).resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=chrome.new_page(viewport={'width':390,'height':840},accept_downloads=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    requests=[];page.on('request',lambda r:requests.append(r.url))
    page.goto(base+'/journal.html')
    page.locator('#jour-period').fill('2025-03')
    page.locator('#jour-accounts').set_input_files(accounts())
    file=page.locator('#jour-posts');button=page.locator('#jour-run');status=page.locator('#jour-status');out=page.locator('#jour-export')
    for mode,hidden in [('header-hidden',7),('movement-hidden',13),('footer-hidden',15),('empty-hidden',None),('visible',None)]:
        file.set_input_files(postings(mode));expect(out).to_be_disabled()
        button.click()
        if hidden and not old:
            expect(status).to_contain_text(f'S03a-DNN · dòng Excel {hidden}: có dữ liệu ở dòng đang ẩn',timeout=8000)
            expect(out).to_be_disabled()
            expect(page.locator('#jour-result')).to_be_empty()
            print(mode,hidden,'blocked',flush=True)
        else:
            expect(status).to_contain_text('Đã đối chiếu',timeout=8000)
            with page.expect_download() as ev:out.click()
            book=load_workbook(BytesIO(ev.value.path().read_bytes()))
            sheet=book['Can doi']; rows=list(sheet.values)
            assert rows[-1][3:5]==(440000,440000),rows[-1]
            assert sheet.freeze_panes=='A2' and sheet['D2'].border.bottom.style=='thin'
            assert [r for r in rows if r[0]=='112'][0][-2:]==(780000,0)
            tr=list(book['Dong nguon S03a'].values)
            assert tr[1][4]=='0007' and tr[4][2]==13 and tr[4][4]=='0008'
            assert not errors and all(r.startswith(base+'/') for r in requests),(errors,requests)
            print(mode,hidden,'accepted raw',flush=True)
            book.close()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    chrome.close()
s.shutdown()
