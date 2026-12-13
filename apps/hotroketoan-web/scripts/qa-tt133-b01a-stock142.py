"""Native B01a-DNN [142] from independent inventory provision, Chromium XLSX round-trip."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from subprocess import run
from sys import argv
from tempfile import TemporaryDirectory
from threading import Thread
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

stage,blank,chrome=map(Path,argv[1:4])
here=Path(__file__).resolve().parent.parent/'tests'
assert sha256(blank.read_bytes()).hexdigest()=='6ebea484ce00adb397281e45eb65206bea6d15405d08fc974343c2ce47529783'

patched='--patched' in argv
m=1_000_000
def nkc(d,name,*,loan=False):
    w=Workbook();s=w.active;s.title='NKC'
    s.append(['Đơn vị: ĐƠN VỊ TEST GIẢ LẬP'])
    s.append(['Địa chỉ: GIẢ LẬP',None,None,None,None,None,'Mẫu số S03a-DNN'])
    s.append([None,None,'SỔ NHẬT KÝ CHUNG'])
    s.append([None,None,'Năm 2025'])
    s.append([None,None,None,None,None,None,'Đơn vị tính: VND'])
    s.append(['Ngày, tháng ghi sổ','Chứng từ',None,'Diễn giải','Đã ghi Sổ Cái','STT dòng','Số hiệu TK đối ứng','Số phát sinh',None])
    s.append([None,'Số hiệu','Ngày, tháng',None,None,None,None,'Nợ','Có'])
    s.append(['A','B','C','D','E','G','H',1,2])
    s.merge_cells('B6:C6');s.merge_cells('H6:I6')
    s.append([None,None,None,'Số trang trước chuyển sang',None,None,None,0,0])
    s.append(['2025-01-05','00042','2025-01-05','Thu',None,1,'11211',70*m,None])
    s.append([None,None,None,None,None,2,'1288' if loan else '131',None,70*m])
    s.append(['2025-07-08','42','2025-07-08','Trả NCC',None,3,'331',11*m,None])
    s.append([None,None,None,None,None,4,'11211',None,11*m])
    s.append(['2025-07-08','00043','2025-07-08','Chi',None,5,'642',4*m,None])
    s.append([None,None,None,None,None,6,'11211',None,4*m])
    s.append([None,None,None,'Cộng chuyển sang trang sau','x','x','x',85*m,85*m])
    f=d/(name+'.xlsx');w.save(f);return f

def bank(d,mode):
    w=Workbook();s=w.active;s.title='PhamVi'
    s.append(['mst','tu_ngay','den_ngay','tien_te','ma_tai_khoan','tk_nhat_ky'])
    s.append(['0123456701','2025-01-01','2025-12-31','VND','00011','11211'])
    z=w.create_sheet('SoDu');z.append(['dau_ky_sao_ke','cuoi_ky_sao_ke','dau_ky_so','cuoi_ky_so']);z.append([100*m,155*m,100*m,155*m])
    st=w.create_sheet('SaoKe');st.append(['ngay','ma_sao_ke','chieu','so_tien'])
    for r in [('2025-01-05','0007','VAO',70*m),('2025-07-08','7','RA',11*m),('2025-07-08','P-02','RA',4*m)]:st.append(r)
    lk=w.create_sheet('DoiChieu');lk.append(['ma_sao_ke','dong_nhat_ky','so_chung_tu'])
    for r in [('0007',10,'00042'),('7',13,'42'),('P-02',15,'00043')]:lk.append(r)
    f=d/(mode+'.xlsx');w.save(f);return f

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
try:
  with TemporaryDirectory() as t, sync_playwright() as p:
    d=Path(t)
    run(['node',str(here/'b01a-bundle-fixture.cjs'),str(stage/'mst-vendor/xlsx.full.min.js'),str(blank),str(d)],check=True)
    v=load_workbook(d/'good.xlsx',read_only=True,data_only=True)
    assert v['01']['R40'].value==195*m
    v.close()
    good_nkc=nkc(d,'journal')
    cases={k:bank(d,k) for k in ('absent',)}
    browser=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':840})
    faults=[];outside=[]
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
    page.goto(url+'/kiem-bo-raw.html')
    f=lambda x:page.locator('#raw-'+x)
    def verify(bfile,note,out=True):
      f('b01').set_input_files(d/(bfile+'.xlsx'));f('nkc').set_input_files(good_nkc);f('evidence').set_input_files(cases['absent'])
      expect(f('save')).to_be_disabled()
      f('confirm').check();f('run').click();expect(f('status')).to_contain_text(note)
      if not out:
        expect(f('save')).to_be_disabled();return None
      with page.expect_download() as v:f('save').click()
      return load_workbook(BytesIO(v.value.path().read_bytes()),read_only=True)
    # 270m historic cost, 20m booked reserve; 250m is carrying amount, unaffected by the disguised error.
    # Separate opening authority: 190m gross less 10m already booked, net 180m.
    for file,now,prior in [('stock142-correct',(270*m,-20*m),(190*m,-10*m)),('stock142-wrong',(230*m,20*m),(190*m,-10*m)),('stock142-prior-wrong',(270*m,-20*m),(170*m,10*m))]:
      wb=load_workbook(d/(file+'.xlsx'),data_only=True,read_only=True)
      ws=wb['01']
      assert tuple(ws[x].value for x in ('R54','R55'))==now
      assert tuple(ws[x].value for x in ('W54','W55'))==prior
      assert [ws[x].value for x in ('R53','W53','R66','R87')]==[250*m,180*m,665*m,665*m]
      wb.close()
    for file,address in [('stock142-wrong','01!R55'),('stock142-prior-wrong','01!W55')]:
      w=verify(file,address if patched else 'Không thấy sai lệch',out=not patched)
      if patched:expect(f('status')).to_contain_text('[142] phải ghi âm')
      else:
        assert any('Kiểm tổng [140]' in row[1] and row[2]==row[3] for row in list(w['B01a'].values)[1:])
        print('RED: sign reversed and gross offset, false-clean',address);w.close()
    for file in ['stock142-correct','stock142-correct-label','good']:
      w=verify(file,'Không thấy sai lệch')
      rows=[row for row in list(w['B01a'].values)[1:] if 'Kiểm tổng [140]' in row[1]]
      assert [(row[2],row[3],row[4]) for row in rows]==[(180*m,180*m,0),(250*m,250*m,0)]
      assert all(w['B01a'].cell(i,3).data_type=='n' for i in range(2,4))
      w.close()
    if patched:verify('stock142-altered-label','[142] không khớp nhãn',out=False)
    print('Correct deduction, official label and zero reserve retain readable XLSX; bad label held in candidate.')
    assert not faults and not outside,(faults,outside)
finally:srv.shutdown()
