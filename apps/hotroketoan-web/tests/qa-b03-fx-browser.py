"""Independent synthetic XLSX across raw B01a/S03a and explicit bank mapping."""
from functools import partial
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
baseline="--baseline" in argv
here=Path(__file__).resolve().parent
m=1_000_000
def nkc(d,name,*,unit='ĐƠN VỊ TEST GIẢ LẬP',footer=True,imbalance=False):
    w=Workbook();s=w.active;s.title='NKC'
    s.append(['Đơn vị: '+unit])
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
    s.append([None,None,None,None,None,2,'131',None,70*m-(1 if imbalance else 0)])
    s.append(['2025-07-08','42','2025-07-08','Trả NCC',None,3,'331',11*m,None])
    s.append([None,None,None,None,None,4,'11211',None,11*m])
    s.append(['2025-07-08','00043','2025-07-08','Chi',None,5,'642',4*m,None])
    s.append([None,None,None,None,None,6,'11211',None,4*m])
    if footer:s.append([None,None,None,'Cộng chuyển sang trang sau','x','x','x',85*m,85*m-(1 if imbalance else 0)])
    f=d/(name+'.xlsx');w.save(f);return f

def bank(d,name,mode='base'):
    w=Workbook();s=w.active;s.title='PhamVi'
    s.append(['mst','tu_ngay','den_ngay','tien_te','ma_tai_khoan','tk_nhat_ky'])
    s.append(['0123456701','2025-01-01','2025-12-31','VND','00011','11211'])
    z=w.create_sheet('SoDu')
    z.append(['dau_ky_sao_ke','cuoi_ky_sao_ke','dau_ky_so','cuoi_ky_so'])
    z.append([100*m,155*m,100*m+(1 if mode=='shift' else 0),155*m+(1 if mode=='shift' else 0)])
    st=w.create_sheet('SaoKe');st.append(['ngay','ma_sao_ke','chieu','so_tien'])
    st.append(['2025-01-05','0007','VAO',70*m]);st.append(['2025-07-08','7','RA',11*m])
    st.append(['2025-07-08' if mode!='date' else '2025-07-09','P-02','RA',4*m])
    if mode=='date-style':st['D2'].number_format='dd/mm/yyyy'
    if mode=='masked':st['B2']=7;st['B2'].number_format='0000'
    lk=w.create_sheet('DoiChieu');lk.append(['ma_sao_ke','dong_nhat_ky','so_chung_tu'])
    lk.append(['0007',10,'00042' if mode!='voucher' else '42'])
    if mode=='swapped':
        lk.append(['7',15,'00043']);lk.append(['P-02',13,'42'])
    elif mode=='duplicate':
        lk.append(['7',13,'42']);lk.append(['P-02',13,'42'])
    else:
        lk.append(['7',13,'42'])
        if mode!='missing':lk.append(['P-02',15,'00043'])
    if mode.startswith('class-'):
       t=w.create_sheet('PhanLoaiB03')
       t.append(['ma_sao_ke','dong_nhat_ky','so_chung_tu','ma_b03','tham_chieu_chung_tu','nguoi_ra_soat'])
       t.append(['0007',10,'00042','01','THU-1','KS1'])
       t.append(['7',13,'42' if mode!='class-key' else '00042','NGOAI_PHAM_VI' if mode=='class-excluded-supplier' else '02','NCC-2','KS1'])
       if mode!='class-omit':
        t.append(['P-02',15,'00043','NGOAI_PHAM_VI' if mode=='class-other' else '01' if mode=='class-dir' else '03','LUONG-3','KS1'])
       if mode=='class-dup':t.append(['P-02',15,'00043','03','LUONG-3','KS1'])
       if mode=='class-number':t['D2']=1;t['D2'].number_format='00'
    if mode.startswith('ledger-'):
       t=w.create_sheet('SoDoiChieuB02')
       t.append(['mst','nam','che_do','tien_te','ma_b02','so_vnd','tham_chieu_so','nguoi_ra_soat'])
       for year,values in [('2025', [100*m,4*m,65*m]), ('2024',[80*m,5*m,70*m])]:
          for code,val in zip(['01','02','11'],values):
             if mode=='ledger-missing' and year=='2024' and code=='02': continue
             t.append(['0123456701',year,'TT133','VND',code,val,'SC-'+year+'-'+code,'KS1'])
       if mode=='ledger-year':t['B2']='2026'
       if mode=='ledger-mst':t['A2']='0123456700'
       if mode=='ledger-duplicate':t['E3']='01'
       if mode=='ledger-date':t['F2'].number_format='dd/mm/yyyy'
       if mode=='ledger-zero':t['F3']=0
       if mode=='ledger-empty-value':t['F3']=None
       if mode=='ledger-formula':t['F3']='=0'
       if mode=='ledger-hidden':t.sheet_state='hidden'
    if mode.startswith("fx-"):
      fx=w.create_sheet("SoDoiChieuTyGia")
      fx.append(["mst","tu_ngay","den_ngay","tien_te","pham_vi","so_vnd","tham_chieu_so","nguoi_ra_soat"])
      row=["0123456701","2025-01-01","2025-12-31","VND","TOAN_BO_TIEN_VA_TUONG_DUONG",0,"FX-LEDGER-05","KS1"]
      if mode=="fx-wrong-scope":row[4]="MOT_TAI_KHOAN_112"
      if mode=="fx-wrong-period":row[1]="2025-02-01"
      if mode=="fx-empty":row[5]=None
      if mode=="fx-styled":row[5]=0
      fx.append(row)
      if mode=="fx-styled":fx["F2"].number_format="0%"
      if mode=="fx-duplicate":fx.append(row)
    f=d/(name+'.xlsx');w.save(f);return f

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
    wrong=nkc(d,'wrongJournal',unit='ĐƠN VỊ KHÁC')
    nofoot=nkc(d,'withoutFooter',footer=False)
    unbalanced=nkc(d,'halfVoucher',imbalance=True)
    cases={k:bank(d,k,k) for k in ('base','swapped','missing','duplicate','shift','voucher','date','date-style','masked','class-good','class-omit','class-key','class-dir','class-dup','class-number','class-other','fx-ok','fx-wrong-scope','fx-wrong-period','fx-empty','fx-styled','fx-duplicate','class-excluded-supplier','ledger-good','ledger-missing','ledger-year','ledger-mst','ledger-duplicate','ledger-date','ledger-zero','ledger-empty-value','ledger-formula','ledger-hidden')}
    browser=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':840})
    faults=[];outside=[]
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
    page.goto(url+'/kiem-bo-raw.html')
    f=lambda x:page.locator('#raw-'+x)
    def verify(mode,note,*,j=good_nkc,bfile='good.xlsx',out=True,b03=False,cls=False,full=False,b02=False,ledger=False):
      f('b01').set_input_files([])
      f('b01').set_input_files(d/bfile);f('nkc').set_input_files(j);f('evidence').set_input_files(cases[mode])
      expect(f('save')).to_be_disabled()
      expect(f('confirm')).not_to_be_checked();f('with-b03').set_checked(b03);f('with-b02').set_checked(b02)
      if cls or f('with-class').is_checked():
        tab=page.get_by_text('Đối chiếu thêm mã dòng tiền B03 (tùy chọn)',exact=True)
        if not f('with-class').is_visible():tab.click()
        f('with-class').set_checked(cls);f('class-full').set_checked(full)
      if ledger:
        tab=page.get_by_text('So doanh thu và giá vốn B02 với sổ (tùy chọn)',exact=True)
        if not f('b02-ledger').is_visible(): tab.click()
        f('b02-ledger').check()
      f('confirm').check();f('run').click()
      expect(f('status')).to_contain_text(note)
      if not out:
        expect(f('save')).to_be_disabled();return None
      with page.expect_download() as w:f('save').click()
      return load_workbook(BytesIO(w.value.path().read_bytes()),read_only=True)
    w=verify('base','Không thấy sai lệch',bfile='b03-fx-offset.xlsx',b03=True)
    assert all(r[0]=="Khớp" for r in list(w["B03TrucTiep"].values)[1:])
    if baseline:
      assert "B03TyGia" not in w.sheetnames
      print("Baseline: wrong FX +1m offsets wrong investment, all formula checks pass")
    else:
      x=list(w["B03TyGia"].values)[1:]
      assert (x[0][0],x[0][2:5])==("Chưa đối chứng",(m,None,None)),x
      assert x[1][0]=="Chưa đối chứng" and x[1][3] is None
      w=verify("fx-ok","Có 1 sai lệch",bfile="b03-fx-offset.xlsx",b03=True)
      x=list(w["B03TyGia"].values)[1:]
      assert x[0][0]=="Cần rà" and x[0][2:5]==(m,0,m) and "R64" in x[0][5] and "F2" in x[0][5],x
      w=verify("fx-ok","Không thấy sai lệch",bfile="b03-good.xlsx",b03=True)
      assert list(w["B03TyGia"].values)[1][2:5]==(0,0,0)
      for mode,note in [("fx-wrong-scope","toàn bộ tiền"),("fx-wrong-period","cùng MST và kỳ"),
                        ("fx-empty","SoDoiChieuTyGia!F2"),("fx-styled","SoDoiChieuTyGia!F2"),("fx-duplicate","một dòng đã rà")]:
        verify(mode,note,bfile="b03-good.xlsx",b03=True,out=False)
      w=verify("base","Không thấy sai lệch")
      assert "B03TyGia" not in w.sheetnames
      assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
      print("9 Chromium input-to-download scenarios, signed +1m discrepancy and exact source cells reopened; no network")
    assert not outside and not faults,(outside,faults)
    browser.close()
finally:
    srv.shutdown();srv.server_close()
