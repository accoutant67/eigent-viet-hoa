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
    cases={k:bank(d,k,k) for k in ('base','swapped','missing','duplicate','shift','voucher','date','date-style','masked','class-good','class-omit','class-key','class-dir','class-dup','class-number','class-other','class-excluded-supplier','ledger-good','ledger-missing','ledger-year','ledger-mst','ledger-duplicate','ledger-date','ledger-zero','ledger-empty-value','ledger-formula','ledger-hidden')}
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
    w=verify('class-good','Không thấy sai lệch',bfile='b03-class-ok.xlsx',b03=True,cls=True,full=True)
    lines=list(w['B03PhanLoai'].values)[1:];assert [(l[1],l[2],l[3],l[4]) for l in lines]==[
      ('01',70*m,70*m,0),('02',-11*m,-11*m,0),('03',-4*m,-4*m,0)]
    assert w['VungCanCu']['D2'].value=='00042' and w['VungCanCu']['E2'].value=='01'; w.close()
    w=verify('class-good','Có 2 sai lệch',bfile='b03-class-swap.xlsx',b03=True,cls=True,full=True)
    lines=list(w['B03PhanLoai'].values)[1:]
    assert [(l[1],l[4],l[5].split('!')[1]) for l in lines if l[0]=='Cần rà']==[('02',-m,'R41'),('03',m,'R42')]
    assert all(l[0]=='Khớp' for l in list(w['B03TrucTiep'].values)[1:]);w.close()
    w=verify('class-omit','Không thấy sai lệch',bfile='b03-class-swap.xlsx',b03=True,cls=True)
    lines=list(w['B03PhanLoai'].values)[1:]
    assert all(l[0]=='Một phần, không kết luận' and l[4] is None for l in lines) and lines[2][3] is None;w.close()
    w=verify('class-other','Không thấy sai lệch',bfile='b03-class-ok.xlsx',b03=True,cls=True)
    assert list(w['VungCanCu'].values)[-1][4]=='NGOAI_PHAM_VI';w.close()
    w=verify('class-excluded-supplier','Không thấy sai lệch',bfile='b03-class-excluded-swap.xlsx',b03=True,cls=True)
    lines=list(w['B03PhanLoai'].values)[1:]
    assert lines[1][0]=='Một phần, không kết luận' and lines[1][3:5]==(None,None)
    assert all(l[0]=='Khớp' for l in list(w['B03TrucTiep'].values)[1:])
    assert any(l[4]=='NGOAI_PHAM_VI' and l[7]==-11*m for l in list(w['VungCanCu'].values)[1:]);w.close()
    verify('class-excluded-supplier','không xác nhận đối chứng đầy đủ',bfile='b03-class-excluded-swap.xlsx',
           b03=True,cls=True,full=True,out=False)
    verify('class-omit','Chưa đủ căn cứ',bfile='b03-class-ok.xlsx',b03=True,cls=True,full=True,out=False)
    for label,error in [('class-key','khóa sao kê'),('class-dir','chiều giao dịch'),('class-dup','bị lặp'),('class-number','PhanLoaiB03!D2')]:
      verify(label,error,bfile='b03-class-ok.xlsx',b03=True,cls=True,out=False)
    w=verify('base','Không thấy sai lệch',bfile='b02-good.xlsx',b02=True)
    checks=list(w['B02CongThuc'].values)[1:]
    assert len(checks)==12 and all(r[0]=='Khớp' for r in checks)
    assert [r[2] for r in checks]==[96*m,31*m,21*m,-6*m,15*m,17*m,75*m,5*m,-m,-3*m,-4*m,-4*m]
    source=list(w['B02Nguon'].values)[1:]
    assert [r[0] for r in source]==['01','02','10','11','20','21','22','23','24','30','31','32','40','50','51','60']
    assert source[-1][2:]==(17*m,-4*m,'01-1!J37','01-1!K37')
    assert w['B02Nguon']['C17'].data_type=='n'
    w.close()
    f('with-b02').uncheck();expect(f('save')).to_be_disabled()
    w=verify('base','Có 1 sai lệch',bfile='b02-prior-one.xlsx',b02=True)
    failures=[r for r in list(w['B02CongThuc'].values)[1:] if r[0]=='Cần rà']
    assert failures==[('Cần rà','Năm trước · Kiểm tổng [60]',-4*m+1,-4*m,1,'01-1!K37 | 01-1!K35 | 01-1!K36')];w.close()
    w=verify('base','Có 1 sai lệch',bfile='b02-interest-twice.xlsx',b02=True)
    failures=[r for r in list(w['B02CongThuc'].values)[1:] if r[0]=='Cần rà']
    assert len(failures)==1 and '[30]' in failures[0][1] and failures[0][4]==-m;w.close()
    for scenario,at in [('wrong-formula','J31'),('input-formula','J22'),('uncached','J24'),('date','K28'),('bad-mst','E5'),
                        ('duplicate','H38'),('wrong-label','H29'),('wrong-currency','J19'),('stale-year','F3'),('absent','sheet HTKK 01-1'),('hidden','sheet HTKK 01-1')]:
      verify('base',at,bfile='b02-'+scenario+'.xlsx',b02=True,out=False)
    w=verify('base','Không thấy sai lệch',bfile='b02-prior-one.xlsx',b02=False)
    assert 'B02CongThuc' not in w.sheetnames;w.close()
    w=verify('ledger-good','Không thấy sai lệch',bfile='b02-good.xlsx',b02=True,ledger=True)
    lines=list(w['B02DoiChieuSo'].values)[1:]
    assert len(lines)==10 and all(r[0]=='Khớp' and r[4]==0 for r in lines)
    assert [r[2] for r in lines]==[100*m,4*m,96*m,65*m,31*m,80*m,5*m,75*m,70*m,5*m]
    assert lines[3][-1]=='01-1!J25 · SoDoiChieuB02!4 (SC-2025-11; KS1)'
    w.close()
    w=verify('ledger-good','Có 3 sai lệch',bfile='b02-locked-profit.xlsx',b02=True,ledger=True)
    assert w['B02Nguon']['C17'].value==17*m
    assert all(r[0]=='Khớp' for r in list(w['B02CongThuc'].values)[1:])
    assert [(r[1],r[4]) for r in list(w['B02DoiChieuSo'].values)[1:] if r[0]=='Cần rà']==[(f'2025 · B02 [{code}]',1) for code in ['01','10','11']]
    w.close()
    w=verify('ledger-zero','Có 3 sai lệch',bfile='b02-good.xlsx',b02=True,ledger=True)
    assert w['B02DoiChieuSo']['D3'].value==0;w.close()
    for case,note in [('ledger-missing','thiếu chỉ tiêu'),('ledger-year','lệch MST, năm'),('ledger-mst','lệch MST, năm'),('ledger-duplicate','trùng chỉ tiêu'),('ledger-date','SoDoiChieuB02!F2'),('ledger-empty-value','SoDoiChieuB02!F3'),('ledger-formula','ô công thức'),('ledger-hidden','phải hiển thị'),('base','có sheet SoDoiChieuB02')]:
      verify(case,note,bfile='b02-good.xlsx',b02=True,ledger=True,out=False)
    assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
    assert not outside and not faults,(outside,faults)
    browser.close()
    print('Prior 37-case suite plus 15 B02 formula scenarios and 12 reviewed-ledger scenarios; Excel outputs reopened; no network.')
finally:
    srv.shutdown();srv.server_close()
