"""Synthetic native B03 classifier reliance, Chromium XLSX round-trip."""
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
    z=w.create_sheet('SoDu')
    z.append(['dau_ky_sao_ke','cuoi_ky_sao_ke','dau_ky_so','cuoi_ky_so'])
    z.append([100*m,155*m,100*m,155*m])
    st=w.create_sheet('SaoKe');st.append(['ngay','ma_sao_ke','chieu','so_tien'])
    for r in [('2025-01-05','0007','VAO',70*m),('2025-07-08','7','RA',11*m),('2025-07-08','P-02','RA',4*m)]:st.append(r)
    lk=w.create_sheet('DoiChieu');lk.append(['ma_sao_ke','dong_nhat_ky','so_chung_tu'])
    for r in [('0007',10,'00042'),('7',13,'42'),('P-02',15,'00043')]:lk.append(r)
    t=w.create_sheet('PhanLoaiB03')
    t.append(['ma_sao_ke','dong_nhat_ky','so_chung_tu','ma_b03','tham_chieu_chung_tu','nguoi_ra_soat'])
    t.append(['0007',10,'00042','NGOAI_PHAM_VI' if mode=='class-loan-excluded' else '01','THU-1','KS1'])
    t.append(['7',13,'42','02','NCC-2','KS1'])
    t.append(['P-02',15,'00043','03','LUONG-3','KS1'])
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
    cases={k:bank(d,k) for k in ('class-good','class-loan-excluded')}
    browser=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':840})
    faults=[];outside=[]
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
    page.goto(url+'/kiem-bo-raw.html')
    f=lambda x:page.locator('#raw-'+x)
    def verify(mode,note,*,j=good_nkc,bfile,out=True,full=False):
      f('b01').set_input_files([])
      f('b01').set_input_files(d/bfile);f('nkc').set_input_files(j);f('evidence').set_input_files(cases[mode])
      expect(f('save')).to_be_disabled()
      expect(f('confirm')).not_to_be_checked();f('with-b03').check()
      if not f('with-class').is_visible():
        page.get_by_text('Đối chiếu thêm mã dòng tiền B03 (tùy chọn)',exact=True).click()
      f('with-class').check();f('class-full').set_checked(full)
      f('confirm').check();f('run').click()
      expect(f('status')).to_contain_text(note)
      if not out:
        expect(f('save')).to_be_disabled();return None
      with page.expect_download() as w:f('save').click()
      return load_workbook(BytesIO(w.value.path().read_bytes()),read_only=True)

    loan=nkc(d,'loan',loan=True)
    wb=load_workbook(loan,read_only=True)
    assert [(wb['NKC'].cell(i,7).value,wb['NKC'].cell(i,8).value,wb['NKC'].cell(i,9).value) for i in [10,11]]==[('11211',70*m,None),('1288',None,70*m)]
    wb.close()

    # Independent oracles: reclassify 70m collected principal without moving any cash.
    # B03 includes 8m other company operating payouts outside the scoped bank and unrelated investing cash of -21m.
    with_form=d/'b03-class-principal.xlsx'
    before=load_workbook(d/'b03-class-ok.xlsx',data_only=True,read_only=True)
    right=load_workbook(with_form,data_only=True,read_only=True)
    a,z=before['01-2'],right['01-2']
    assert [a[x].value for x in ['R40','R52','R47','R54','R62','R65']]==[70*m,0,42*m,-21*m,75*m,195*m]
    assert [z[x].value for x in ['R40','R52','R47','R54','R62','R65']]==[0,70*m,-28*m,49*m,75*m,195*m]
    before.close();right.close()
    for full in (False,True):
      result=verify('class-good','căn cứ [24]' if patched else 'Không thấy sai lệch',j=loan,
          bfile='b03-class-ok.xlsx',full=full,out=not patched)
      print('PRINCIPAL MISCLASSIFIED AS B03 [01], FULL=',full,f('status').inner_text())
      if result is not None:
        rows=list(result['B03PhanLoai'].values)
        assert rows[1][1:4]==('01',70*m,70*m),rows
        if full: assert rows[1][0]=='Khớp trong phạm vi đã xác nhận'
        result.close()
      else:
        expect(f('status')).to_contain_text('PhanLoaiB03!2')
        expect(f('status')).to_contain_text('NKC!10 và NKC!11')
    w=verify('class-loan-excluded','Không thấy sai lệch',j=loan,bfile='b03-class-principal.xlsx',full=False)
    assert list(w['B03PhanLoai'].values)[1][2:4]==(0,None)
    assert any(r[4]=='NGOAI_PHAM_VI' and r[-1]==70*m for r in w['VungCanCu'].values)
    print('CLEAN partial scope preserves 70m principal trace, does not certify [24]');w.close()
    verify('class-loan-excluded','không xác nhận đối chứng đầy đủ',j=loan,bfile='b03-class-principal.xlsx',full=True,out=False)
    w=verify('class-good','Không thấy sai lệch',bfile='b03-class-ok.xlsx',full=True)
    assert list(w['B03PhanLoai'].values)[1][1:5]==('01',70*m,70*m,0)
    print('CLEAN ordinary customer receivable still matches B03 [01] at 70m');w.close()
    assert not faults and not outside,(faults,outside)
    browser.close()
finally:
  srv.shutdown()
