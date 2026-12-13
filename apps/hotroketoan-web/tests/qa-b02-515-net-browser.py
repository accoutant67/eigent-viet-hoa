"""Synthetic native B02 interest, TK 515, TK 635 and TK 642, Chrome XLSX round-trip."""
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
       if mode.startswith('ledger-interest'):
          t.insert_rows(5)
          for i,value in enumerate(['0123456701','2025','TT133','VND','23',3*m,'FAKE-23-2025','KT1'],1):
             t.cell(5,i,value)
          if mode!='ledger-interest-missing':
             t.append(['0123456701','2024','TT133','VND','23',0,'FAKE-23-2024','KT1'])
       if mode.startswith('ledger-642'):
          for year,code,value in [('2025','23',3*m),('2024','23',0),('2025','24',11*m),('2024','24',4*m)]:
             if mode=='ledger-642-missing' and year=='2024' and code=='24':continue
             t.append(['0123456701',year,'TT133','VND',code,value,'FAKE-'+code+'-'+year,'KT1'])
       if mode.startswith(('ledger-635','ledger-515','ledger-711','ledger-811','ledger-821')):
          for year,code,value in [('2025','23',3*m),('2024','23',0),('2025','24',11*m),('2024','24',4*m),('2025','22',10*m),('2024','22',2*m)]:
             if mode=='ledger-635-missing' and year=='2024' and code=='22':continue
             if mode=='ledger-635-negative' and year=='2025' and code=='22':value=-value
             t.append(['0123456701',year,'TT133','VND',code,value,'FAKE-'+code+'-'+year,'KT1'])
       if mode.startswith(('ledger-515','ledger-711','ledger-811','ledger-821')):
          if mode == 'ledger-515-only':
             t.delete_rows(12,2)
          for year,value in [('2025',3*m),('2024',0)]:
             if mode=='ledger-515-missing' and year=='2024':continue
             if mode=='ledger-515-negative' and year=='2025':value=-value
             t.append(['0123456701',year,'TT133','VND','21',value,'FAKE-515-'+year,'KT1'])
       if mode.startswith(('ledger-711','ledger-811','ledger-821')):
          for year,value in [('2025',5*m),('2024',m)]:
             if mode=='ledger-711-missing' and year=='2024':continue
             if mode=='ledger-711-negative' and year=='2025':value=-value
             t.append(['0123456701',year,'TT133','VND','31',value,'FAKE-711-'+year,'KT1'])
       if mode.startswith(('ledger-811','ledger-821')):
          t['F16']=3*m
          if mode=='ledger-811-only':
             t.delete_rows(16,2)
          for year,value in [('2025',9*m),('2024',4*m)]:
             if mode=='ledger-811-missing' and year=='2024':continue
             if mode=='ledger-811-negative' and year=='2025':value=-value
             t.append(['0123456701',year,'TT133','VND','32',value,'FAKE-811-'+year,'KT1'])
       if mode.startswith('ledger-821'):
          t['F7']=61*m
          for year,value in [('2025',-2*m),('2024',m)]:
             if mode=='ledger-821-missing' and year=='2024':continue
             t.append(['0123456701',year,'TT133','VND','51',value,'FAKE-821-'+year,'KT1'])
          if mode=='ledger-821-only-old-scope':t.delete_rows(20,2)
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
    cases={k:bank(d,k,k) for k in ('base','swapped','missing','duplicate','shift','voucher','date','date-style','masked','class-good','class-omit','class-key','class-dir','class-dup','class-number','class-other','class-excluded-supplier','ledger-good','ledger-missing','ledger-year','ledger-mst','ledger-duplicate','ledger-date','ledger-zero','ledger-empty-value','ledger-formula','ledger-hidden','ledger-interest','ledger-interest-missing','ledger-642','ledger-642-missing','ledger-635','ledger-635-missing','ledger-635-negative','ledger-515','ledger-515-only','ledger-515-missing','ledger-515-negative','ledger-711','ledger-711-missing','ledger-711-negative','ledger-811','ledger-811-only','ledger-811-missing','ledger-811-negative','ledger-821','ledger-821-missing','ledger-821-only-old-scope')}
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

    w=verify('ledger-interest','Không thấy sai lệch',bfile='b02-interest-reviewed.xlsx',b02=True,ledger=True)
    assert all(r[0]=='Khớp' for r in list(w['B02DoiChieuSo'].values)[1:])
    assert len(list(w['B02DoiChieuSo'].values))==13
    assert list(w['B02DoiChieuSo'].values)[-1][2:5]==(0,0,0)
    assert w['B02Nguon']['C17'].value==9*m;w.close()
    w=verify('ledger-interest','Có 1 sai lệch',bfile='b02-interest-capitalized.xlsx',b02=True,ledger=True)
    issues=[r for r in list(w['B02DoiChieuSo'].values)[1:] if r[0]=='Cần rà']
    assert issues==[('Cần rà','2025 · B02 [23]',8*m,3*m,5*m,'01-1!J29 · SoDoiChieuB02!5 (FAKE-23-2025; KT1)')],issues
    assert all(r[0]=='Khớp' for r in list(w['B02CongThuc'].values)[1:])
    assert w['B02Nguon']['C17'].value==9*m;w.close()
    verify('ledger-interest-missing','cả hai năm',bfile='b02-interest-reviewed.xlsx',b02=True,ledger=True,out=False)
    w=verify('ledger-good','Không thấy sai lệch',bfile='b02-interest-capitalized.xlsx',b02=True,ledger=True)
    assert len(list(w['B02DoiChieuSo'].values))==11
    assert not any('[23]' in r[1] for r in list(w['B02DoiChieuSo'].values)[1:]);w.close()
    w=verify('ledger-642','Không thấy sai lệch',bfile='b02-642-reviewed.xlsx',b02=True,ledger=True)
    z=list(w['B02DoiChieuSo'].values)[1:];assert len(z)==14 and all(r[0]=='Khớp' for r in z)
    assert w['B02Nguon']['C17'].value==5*m; w.close()
    w=verify('ledger-642','Có 1 sai lệch',bfile='b02-642-shifted.xlsx',b02=True,ledger=True)
    z=[r for r in list(w['B02DoiChieuSo'].values)[1:] if r[0]=='Cần rà']
    assert z==[('Cần rà','2025 · B02 [24]',15*m,11*m,4*m,'01-1!J30 · SoDoiChieuB02!10 (FAKE-24-2025; KT1)')],z
    assert len(list(w['B02CongThuc'].values))==13 and all(r[0]=='Khớp' for r in list(w['B02CongThuc'].values)[1:])
    assert w['B02Nguon']['C17'].value==5*m; w.close()
    verify('ledger-642-missing','[24] thì cần số từ sổ đã rà của cả hai năm',bfile='b02-642-reviewed.xlsx',b02=True,ledger=True,out=False)
    w=verify('ledger-642','Không thấy sai lệch',bfile='b02-635-shifted.xlsx',b02=True,ledger=True)
    assert len(list(w['B02DoiChieuSo'].values))==15
    assert all(r[0]=='Khớp' for r in list(w['B02DoiChieuSo'].values)[1:]);w.close()
    w=verify('ledger-635','Không thấy sai lệch',bfile='b02-642-reviewed.xlsx',b02=True,ledger=True)
    assert len(list(w['B02DoiChieuSo'].values))==17
    assert all(r[0]=='Khớp' for r in list(w['B02DoiChieuSo'].values)[1:]);w.close()
    w=verify('ledger-635','Có 1 sai lệch',bfile='b02-635-shifted.xlsx',b02=True,ledger=True)
    errors=[r for r in list(w['B02DoiChieuSo'].values)[1:] if r[0]=='Cần rà']
    assert errors==[('Cần rà','2025 · B02 [22]',14*m,10*m,4*m,'01-1!J28 · SoDoiChieuB02!12 (FAKE-22-2025; KT1)')],errors
    assert all(r[0]=='Khớp' for r in list(w['B02CongThuc'].values)[1:])
    assert w['B02Nguon']['C17'].value==5*m;w.close()
    verify('ledger-635-missing','[22] thì cần số từ sổ đã rà của cả hai năm',bfile='b02-642-reviewed.xlsx',b02=True,ledger=True,out=False)
    verify('ledger-635-negative','[22] âm ngoài phạm vi',bfile='b02-642-reviewed.xlsx',b02=True,ledger=True,out=False)
    for mode,bfile,expected in [('ledger-515','b02-642-reviewed.xlsx',[]),('ledger-515-only','b02-635-shifted.xlsx',['21']),('ledger-515','b02-635-shifted.xlsx',['21','22'])]:
       w=verify(mode,'Có '+str(len(expected))+' sai lệch' if expected else 'Không thấy sai lệch',bfile=bfile,b02=True,ledger=True)
       rows=list(w['B02DoiChieuSo'].values)[1:]
       assert len(rows)==(16 if mode=='ledger-515-only' else 18)
       errors=[r for r in rows if r[0]=='Cần rà']
       want={'21':('Cần rà','2025 · B02 [21]',7*m,3*m,4*m,'01-1!J27 · SoDoiChieuB02!'+('12' if mode=='ledger-515-only' else '14')+' (FAKE-515-2025; KT1)'), '22':('Cần rà','2025 · B02 [22]',14*m,10*m,4*m,'01-1!J28 · SoDoiChieuB02!12 (FAKE-22-2025; KT1)')}
       assert errors==[want[k] for k in expected],errors
       assert len(list(w['B02CongThuc'].values))==13 and all(r[0]=='Khớp' for r in list(w['B02CongThuc'].values)[1:])
       assert w['B02Nguon']['C17'].value==5*m; w.close()
    verify('ledger-515-missing','[21] thì cần số từ sổ đã rà của cả hai năm',bfile='b02-642-reviewed.xlsx',b02=True,ledger=True,out=False)
    verify('ledger-515-negative','[21] âm ngoài phạm vi',bfile='b02-642-reviewed.xlsx',b02=True,ledger=True,out=False)
    for bfile,expected in [('b02-other-reviewed.xlsx',[]),('b02-other-shifted.xlsx',[('Cần rà','2025 · B02 [31]',15*m,5*m,10*m,'01-1!J32 · SoDoiChieuB02!16 (FAKE-711-2025; KT1)')])]:
       w=verify('ledger-711','Có 1 sai lệch' if expected else 'Không thấy sai lệch',bfile=bfile,b02=True,ledger=True)
       data=list(w['B02DoiChieuSo'].values)[1:]
       assert len(data)==20 and [r for r in data if r[0]=='Cần rà']==expected,data
       assert len(list(w['B02CongThuc'].values))==13 and all(r[0]=='Khớp' for r in list(w['B02CongThuc'].values)[1:])
       assert w['B02Nguon']['C17'].value==5*m; w.close()
    w=verify('ledger-515','Không thấy sai lệch',bfile='b02-other-shifted.xlsx',b02=True,ledger=True)
    assert len(list(w['B02DoiChieuSo'].values))==19;w.close()
    verify('ledger-711-missing','[31] thì cần số từ sổ đã rà của cả hai năm',bfile='b02-other-reviewed.xlsx',b02=True,ledger=True,out=False)
    verify('ledger-711-negative','[31] âm ngoài phạm vi',bfile='b02-other-reviewed.xlsx',b02=True,ledger=True,out=False)
    for mode,bfile,codes,rows in [('ledger-811','b02-loss-reviewed.xlsx',[],22),('ledger-811-only','b02-loss-shifted.xlsx',['32'],20),('ledger-811','b02-loss-shifted.xlsx',['31','32'],22)]:
       w=verify(mode,'Có '+str(len(codes))+' sai lệch' if codes else 'Không thấy sai lệch',bfile=bfile,b02=True,ledger=True)
       data=list(w['B02DoiChieuSo'].values)[1:]
       want={'31':('Cần rà','2025 · B02 [31]',10*m,3*m,7*m,'01-1!J32 · SoDoiChieuB02!16 (FAKE-711-2025; KT1)'),
             '32':('Cần rà','2025 · B02 [32]',16*m,9*m,7*m,'01-1!J33 · SoDoiChieuB02!'+('16' if mode=='ledger-811-only' else '18')+' (FAKE-811-2025; KT1)')}
       assert len(data)==rows and [r for r in data if r[0]=='Cần rà']==[want[k] for k in codes],data
       assert len(list(w['B02CongThuc'].values))==13 and all(r[0]=='Khớp' for r in list(w['B02CongThuc'].values)[1:])
       assert w['B02Nguon']['C17'].value==5*m; w.close()
    verify('ledger-811-missing','[32] thì cần số từ sổ đã rà của cả hai năm',bfile='b02-loss-reviewed.xlsx',b02=True,ledger=True,out=False)
    verify('ledger-811-negative','[32] âm ngoài phạm vi',bfile='b02-loss-reviewed.xlsx',b02=True,ledger=True,out=False)
    for mode,bfile,expected,pat in [('ledger-821','b02-tax-reviewed.xlsx',[],9*m),('ledger-821','b02-tax-sign-lost.xlsx',[('Cần rà','2025 · B02 [51]',2*m,-2*m,4*m,'01-1!J36 · SoDoiChieuB02!20 (FAKE-821-2025; KT1)')],5*m),('ledger-821-only-old-scope','b02-tax-sign-lost.xlsx',[],5*m)]:
       w=verify(mode,'Có 1 sai lệch' if expected else 'Không thấy sai lệch',bfile=bfile,b02=True,ledger=True)
       rows=list(w['B02DoiChieuSo'].values)[1:]
       assert len(rows)==(22 if mode=='ledger-821-only-old-scope' else 24)
       assert [r for r in rows if r[0]=='Cần rà']==expected,rows
       assert len(list(w['B02CongThuc'].values))==13 and all(r[0]=='Khớp' for r in list(w['B02CongThuc'].values)[1:])
       assert w['B02Nguon']['C17'].value==pat; w.close()
    verify('ledger-821-missing','[51] thì cần số từ sổ đã rà của cả hai năm',bfile='b02-tax-reviewed.xlsx',b02=True,ledger=True,out=False)
    assert not faults and not outside,(faults,outside)
    print('31 Chromium scenarios, 20 real XLSX downloads reopened: J27/J28/J29/J30/J32/J33/J36 mismatches traced, missing/unsupported scopes held.')
    browser.close()
finally:
  srv.shutdown()
