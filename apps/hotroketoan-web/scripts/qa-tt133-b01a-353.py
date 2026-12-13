"""Native B01a-DNN [319] vs independent TK353, Chromium XLSX round-trip."""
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
    if mode!='absent':
      t=w.create_sheet('SoDoiChieu353')
      t.append(['mst','tu_ngay','den_ngay','che_do','tien_te','tai_khoan','co_dau','co_cuoi','tham_chieu_so','nguoi_ra_soat'])
      if mode!='empty':
       r=['0123456701','2025-01-01','2025-12-31','TT133','VND','353',6*m,10*m,'SC-353-2025','KS1']
       if mode=='bad-period':r[2]='2024-12-31'
       if mode=='missing':r[7]=None
       if mode=='zero':r[6]=r[7]=0
       t.append(r)
       if mode=='hidden':t.sheet_state='hidden'
       if mode=='duplicate':t.append(r)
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
    cases={k:bank(d,k) for k in ('absent','empty','good','bad-period','missing','zero','hidden','duplicate')}
    browser=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':840})
    faults=[];outside=[]
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
    page.goto(url+'/kiem-bo-raw.html')
    f=lambda x:page.locator('#raw-'+x)
    def verify(mode,note,*,bfile,out=True,on=False):
      f('b01').set_input_files(d/bfile);f('nkc').set_input_files(good_nkc);f('evidence').set_input_files(cases[mode])
      expect(f('save')).to_be_disabled()
      if on:
        tab=page.get_by_text('So quỹ khen thưởng, phúc lợi TK 353 (tùy chọn)',exact=True)
        if not f('with-353').is_visible():tab.click()
        f('with-353').check()
      f('confirm').check();f('run').click();expect(f('status')).to_contain_text(note)
      if not out:
        expect(f('save')).to_be_disabled();return None
      with page.expect_download() as v:f('save').click()
      return load_workbook(BytesIO(v.value.path().read_bytes()),read_only=True)

    correct=load_workbook(d/'fund353-correct.xlsx',data_only=True,read_only=True)
    wrong=load_workbook(d/'fund353-swapped.xlsx',data_only=True,read_only=True)
    oracle=['W77','R77','R73','R68','R87']
    assert [correct['01'][x].value for x in oracle]==[6*m,10*m,0,200*m,665*m]
    assert [wrong['01'][x].value for x in oracle]==[6*m,4*m,6*m,200*m,665*m]
    correct.close();wrong.close()
    if not patched:
      w=verify('absent','Không thấy sai lệch',bfile='fund353-swapped.xlsx')
      assert 'B01aDoiChieu353' not in w.sheetnames
      w.close()
      verify('good','chỉ hỗ trợ thêm',bfile='fund353-swapped.xlsx',out=False)
      print('BASELINE: shifted [319] by 6m without any warning in existing checks; cannot supply independent TK353.')
    else:
      verify('good','Bật đối chiếu [319]',bfile='fund353-swapped.xlsx',out=False)
      w=verify('good','Có 1 sai lệch',bfile='fund353-swapped.xlsx',on=True)
      a=list(w['B01aDoiChieu353'].values)
      assert a[1][2:5]==(6*m,6*m,0)
      assert a[2][:5]==('Cần rà','Cuối năm · B01a [319]',4*m,10*m,-6*m)
      assert '01!R77' in a[2][-1] and 'SoDoiChieu353!H2' in a[2][-1]
      assert all(c.data_type=='n' for c in w['B01aDoiChieu353'][3][2:5])
      w.close()
      w=verify('good','Không thấy sai lệch',bfile='fund353-correct.xlsx',on=True)
      assert list(w['B01aDoiChieu353'].values)[2][2:5]==(10*m,10*m,0);w.close()
      w=verify('zero','Không thấy sai lệch',bfile='fund353-zero.xlsx',on=True)
      assert list(w['B01aDoiChieu353'].values)[2][2:5]==(0,0,0);w.close()
      for mode,msg in [('absent','đúng một dòng'),('empty','đúng một dòng'),('bad-period','cùng MST, kỳ'),('duplicate','đúng một dòng'),('missing','SoDoiChieu353!H2'),('hidden','sheet căn cứ phải hiển thị')]:
       verify(mode,msg,bfile='fund353-correct.xlsx',on=True,out=False)
      w=verify('absent','Không thấy sai lệch',bfile='fund353-correct.xlsx')
      assert 'B01aDoiChieu353' not in w.sheetnames
      assert any('chưa đối chiếu' in row[1] for row in w['PhamVi'].values if row[0]=='TK 353'); w.close()
      print('PATCH: one exact -6m difference, correct and zero pass; unused/missing/out-of-scope/duplicate/hidden sources held.')
    assert not faults and not outside,(faults,outside)
finally:srv.shutdown()
