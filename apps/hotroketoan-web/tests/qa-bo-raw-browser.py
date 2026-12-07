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
    cases={k:bank(d,k,k) for k in ('base','swapped','missing','duplicate','shift','voucher','date','date-style','masked')}
    browser=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':840})
    faults=[];outside=[]
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
    page.goto(url+'/kiem-bo-raw.html')
    f=lambda x:page.locator('#raw-'+x)
    def verify(mode,note,*,j=good_nkc,bfile='good.xlsx',out=True,b03=False):
      f('b01').set_input_files([])
      f('b01').set_input_files(d/bfile);f('nkc').set_input_files(j);f('evidence').set_input_files(cases[mode])
      expect(f('save')).to_be_disabled()
      expect(f('confirm')).not_to_be_checked();f('with-b03').set_checked(b03);f('confirm').check();f('run').click()
      expect(f('status')).to_contain_text(note)
      if not out:
        expect(f('save')).to_be_disabled();return None
      with page.expect_download() as w:f('save').click()
      return load_workbook(BytesIO(w.value.path().read_bytes()),read_only=True)
    w=verify('base','Không thấy sai lệch')
    assert w.sheetnames==['PhamVi','B01a','NganHang','GiaoDich']
    assert [(r[0],r[1],r[6],r[7],r[8]) for r in list(w['GiaoDich'].values)[1:]]==[
      ('Khớp','0007',70*m,'NKC!10','00042'),('Khớp','7',11*m,'NKC!13','42'),('Khớp','P-02',4*m,'NKC!15','00043')]
    assert w['NganHang']['C2'].value==155*m and w['NganHang']['C2'].data_type=='n'
    w.close()
    w=verify('swapped','Có 2 sai lệch')
    rows=list(w['GiaoDich'].values)[1:]
    assert [r[2] for r in rows[1:]]==['Lệch số tiền']*2
    assert all(r[0]=='Khớp' for r in list(w['NganHang'].values)[1:]);w.close()
    w=verify('shift','Có 2 sai lệch')
    assert [r[4] for r in list(w['NganHang'].values)[1:] if r[0]=='Cần rà']==[1,1];w.close()
    for mode,n in [('missing',2),('voucher',2),('date',1)]:
      w=verify(mode,f'Có {n} sai lệch');w.close()
    for mode,label in [('duplicate','một dòng bị ghép'),('date-style','SaoKe!D2'),('masked','SaoKe!B2')]:
      verify(mode,label,out=False)
    w=verify('base','Có 2 sai lệch',bfile='offset.xlsx')
    assert sum(r[0]=='Cần rà' for r in list(w['B01a'].values)[1:])==2;w.close()
    w=verify('base','Có 1 sai lệch',j=unbalanced);w.close()
    verify('base','Tên đơn vị hoặc năm',j=wrong,out=False)
    verify('base','tổng cuối trang khớp',j=nofoot,out=False)
    with page.expect_download() as w:f('blank').click()
    w=load_workbook(BytesIO(w.value.path().read_bytes()),read_only=True)
    assert all(len(list(s.values))==1 for s in w)
    w.close()
    w=verify('base','Không thấy sai lệch',bfile='b03-good.xlsx',b03=True)
    a=list(w['B03TrucTiep'].values)
    assert len(a)==13 and a[1][2:4]==(42*m,42*m),a
    assert a[2][2:4]==(-21*m,-21*m) and a[3][2:4]==(54*m,54*m)
    assert a[5][2:4]==(195*m,195*m) and a[6][2:4]==(120*m,120*m)
    assert a[7][2:4]==(195*m,195*m) and all(r[0]=='Khớp' for r in a[1:])
    assert w['NganHang']['C2'].value==155*m;w.close()
    for mode,ndiff in [('cross-groups',2),('b01',2),('prior',1)]:
      w=verify('base',f'Có {ndiff} sai lệch',bfile='b03-'+mode+'.xlsx',b03=True)
      hold=[r for r in list(w['B03TrucTiep'].values)[1:] if r[0]=='Cần rà']
      assert len(hold)==ndiff,hold
      if mode=='cross-groups':assert '20' in hold[0][1] and '30' in hold[1][1]
      if mode=='prior':assert 'Năm trước' in hold[0][1] and hold[0][4]==1
      w.close()
    w=verify('base','Không thấy sai lệch',bfile='b03-same-group.xlsx',b03=True)
    assert 'phân loại' in f('result').inner_text() and 'phân loại' in w['PhamVi']['B11'].value
    w.close()
    for mode,error in [('id','không khớp B01a'),('stale-year','I4'),('date','R41'),('badformula','R65'),
                        ('indirect','B2'),('uncached','R47')]:
      verify('base',error,bfile='b03-'+mode+'.xlsx',b03=True,out=False)
    w=verify('base','Không thấy sai lệch',bfile='b03-sign.xlsx',b03=False)
    assert 'B03TrucTiep' not in w.sheetnames;w.close()
    verify('base','sai dấu',bfile='b03-sign.xlsx',b03=True,out=False)
    assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
    assert not outside and not faults,(outside,faults)
    browser.close()
    print('26 Chromium cases including 13 B03 checks, 14 actual exports plus blank reopened; no network.')
finally:
    srv.shutdown();srv.server_close()
