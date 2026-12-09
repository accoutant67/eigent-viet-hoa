"""Synthetic 331 detail vs native B01a, actual XLSX download and readback."""
from contextlib import closing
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

def bank(d,name):
    w=Workbook();s=w.active;s.title='PhamVi'
    s.append(['mst','tu_ngay','den_ngay','tien_te','ma_tai_khoan','tk_nhat_ky'])
    s.append(['0123456701','2025-01-01','2025-12-31','VND','00011','11211'])
    z=w.create_sheet('SoDu')
    z.append(['dau_ky_sao_ke','cuoi_ky_sao_ke','dau_ky_so','cuoi_ky_so'])
    z.append([100*m,155*m,100*m,155*m])
    st=w.create_sheet('SaoKe');st.append(['ngay','ma_sao_ke','chieu','so_tien'])
    for row in [('2025-01-05','0007','VAO',70*m),('2025-07-08','7','RA',11*m),('2025-07-08','P-02','RA',4*m)]:st.append(row)
    lk=w.create_sheet('DoiChieu');lk.append(['ma_sao_ke','dong_nhat_ky','so_chung_tu'])
    for row in [('0007',10,'00042'),('7',13,'42'),('P-02',15,'00043')]:lk.append(row)
    f=d/(name+'.xlsx');w.save(f);return f

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def vendors(d,variant):
    p=bank(d,'supplier-evidence-'+variant)
    if variant=='missing': return p
    w=load_workbook(p); s=w.create_sheet('SoDoiChieu331')
    s.append(['mst','tu_ngay','den_ngay','che_do','tien_te','tai_khoan','ma_ncc','no_dau','co_dau','no_cuoi','co_cuoi','tham_chieu_so','nguoi_ra_soat'])
    pre=['0123456701','2025-01-01','2025-12-31','TT133','VND','331']
    a,b=[20*m,0,30*m,0],[0,50*m,0,70*m]
    if variant=='flip':a,b=[20*m,0,0,5*m],[0,50*m,30*m,0]
    s.append([*pre,'000A',*a,'SC-331-A','RA1'])
    s.append([*pre,'000B',*b,'SC-331-B','RA1'])
    if variant=='both':s['I2']=1
    if variant=='dup':s['G3']='000a'
    if variant=='missing-zero':s['K2']=None
    if variant=='date':s['H2'].number_format='dd/mm/yyyy'
    if variant=='mst':s['A2']='0123456700'
    if variant=='hidden':s.sheet_state='hidden'
    if variant=='formula':s['H2']='=20000000'
    w.save(p)
    return p

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
try:
  with TemporaryDirectory() as t,sync_playwright() as p:
    d=Path(t)
    run(['node',str(here/'b01a-bundle-fixture.cjs'),str(stage/'mst-vendor/xlsx.full.min.js'),str(blank),str(d)],check=True)
    j=nkc(d,'journal')
    sources={k:vendors(d,k) for k in ('clean','flip','both','dup','missing-zero','date','mst','hidden','formula','missing')}
    b=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=b.new_page(accept_downloads=True,viewport={'width':390,'height':840})
    faults=[];outside=[]
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
    page.goto(url+'/kiem-bo-raw.html')
    f=lambda x:page.locator('#raw-'+x)
    details=page.get_by_text('So số dư nhà cung cấp TK 331 (tùy chọn)',exact=True)
    details.click()
    def verify(mode,src,note,wants=True,use=True):
      f('b01').set_input_files(d/('supplier-'+mode+'.xlsx'));f('nkc').set_input_files(j);f('evidence').set_input_files(sources[src])
      expect(f('with-331')).not_to_be_checked(); expect(f('save')).to_be_disabled()
      f('with-331').set_checked(use);f('confirm').check();f('run').click()
      expect(f('status')).to_contain_text(note)
      if wants:
        with page.expect_download() as dd: f('save').click()
        assert dd.value.suggested_filename.endswith('.xlsx')
        return load_workbook(BytesIO(dd.value.path().read_bytes()),read_only=True,data_only=True)
      expect(f('save')).to_be_disabled()
    for mode,src,wanted,deltas in [
       ('gross','clean',(20,50,30,70),(0,0,0,0)),
       ('net','clean',(20,50,30,70),(-20,-20,-30,-30)),
       ('flip','flip',(20,50,30,5),(0,0,0,0))]:
      with closing(verify(mode,src,'Có 4 sai lệch' if mode=='net' else 'Không thấy sai lệch')) as w:
       data=list(w['B01aDoiChieu331'].values)[1:]
       assert tuple(r[3] for r in data)==tuple(a*m for a in wanted)
       assert tuple(r[4] for r in data)==tuple(a*m for a in deltas)
       assert [r[5].split()[0] for r in data]==['01!W48','01!W69','01!R48','01!R69']
       assert all(r[0]=='Khớp' for r in list(w['B01a'].values)[1:])
       assert len(list(w['B01a'].values))==23
       assert [r[:2] for r in list(w['NguonTK331'].values)[1:]]==[('SoDoiChieu331!2','000A'),('SoDoiChieu331!3','000B')]
    with closing(verify('net','missing','Không thấy sai lệch',use=False)) as w:
       assert 'B01aDoiChieu331' not in w
       assert any(row[0]=='TK 331' and 'chưa đối chiếu' in row[1] for row in w['PhamVi'].values)
       expect(f('result')).to_contain_text('[132]/[311] chưa đối chiếu')
    for variant,note in [('both','đồng thời dư Nợ và Có'),('dup','không hợp lệ hoặc trùng'),('missing-zero','cần số nguyên'),('date','cần số nguyên'),
                         ('mst','cùng MST'),('hidden','phải hiển thị'),('formula','ô công thức'),('missing','cần 1–1.000')]:
      verify('gross',variant,note,wants=False)
    verify('wrong-label','clean','không khớp nhãn',wants=False)
    f('with-331').check()
    with page.expect_download() as dd: f('blank').click()
    with closing(load_workbook(BytesIO(dd.value.path().read_bytes()),read_only=True)) as w:
       assert list(w['SoDoiChieu331'].values)==[
         ('mst','tu_ngay','den_ngay','che_do','tien_te','tai_khoan','ma_ncc','no_dau','co_dau','no_cuoi','co_cuoi','tham_chieu_so','nguoi_ra_soat')]
    # Data wholly independent of the validator: net receivables [130] stay 50m/60m
    # even if [136] is positive, because the gross [131] compensates.
    for opening,year_end,cells in [(-5,-10,()),(5,10,('W52','R52')),(5,-10,('W52',)),
                                  (-5,10,('R52',)),(0,0,())]:
      wf=load_workbook(d/'supplier-gross.xlsx')
      sheet=wf['01']
      sheet['G7']='ĐƠN VỊ TEST GIẢ LẬP'; sheet['G8']='0123456701'; sheet['J3']='Tại ngày 31 tháng 12 năm 2025'
      assert sheet['N52'].value==136 and 'Dự phòng phải thu khó đòi' in sheet['C52'].value
      for col,cash,net,provision in [('W',120,50,opening),('R',195,60,year_end)]:
        for row in range(40,88):
          if type(sheet['N'+str(row)].value) is int:
            sheet[col+str(row)]=0
        for row,value in [(40,cash),(46,net),(47,net-provision),(52,provision),
                          (66,cash+net),(79,cash+net),(80,cash+net),(87,cash+net)]:
          sheet[col+str(row)]=value*m
      mode=f'reserve-{opening}-{year_end}'
      wf.save(d/('supplier-'+mode+'.xlsx')); wf.close()
      if cells:
        verify(mode,'missing','[136]',wants=False,use=False)
        for cell in cells:
          expect(f('status')).to_contain_text(cell)
        for cell in {'W52','R52'}-set(cells):
          expect(f('status')).not_to_contain_text(cell)
      else:
        with closing(verify(mode,'missing','Không thấy sai lệch',use=False)) as w:
          data=list(w['B01a'].values)[1:]
          assert len(data)==22 and all(row[0]=='Khớp' for row in data)
    # [152] must be a deduction. The planted gross-cost substitution preserves [150] and every total.
    for opening,year_end,bad in [(-20,-30,()),(20,30,('W58','R58')),(0,0,()),(-20,30,('R58',))]:
      wf=load_workbook(d/'supplier-gross.xlsx')
      sh=wf['01']
      sh['G7']='ĐƠN VỊ TEST GIẢ LẬP'; sh['G8']='0123456701'; sh['J3']='Tại ngày 31 tháng 12 năm 2025'
      assert sh['N58'].value==152 and sh['C58'].value=='- Giá trị hao mòn lũy kế (*)'
      for col,cash,net,depr in [('W',120,130,opening),('R',195,170,year_end)]:
        for row in range(40,88):
          if type(sh['N'+str(row)].value) is int:
            sh[col+str(row)]=0
        for row,value in [(40,cash),(56,net),(57,net-depr),(58,depr),(66,cash+net),
                          (79,cash+net),(80,cash+net),(87,cash+net)]:
          sh[col+str(row)]=value*m
      mode=f'depr-{opening}-{year_end}'
      wf.save(d/('supplier-'+mode+'.xlsx'));wf.close()
      if bad:
        verify(mode,'missing','[152]',wants=False,use=False)
        for cell in bad:
          expect(f('status')).to_contain_text(cell)
        for cell in {'W58','R58'}-set(bad):
          expect(f('status')).not_to_contain_text(cell)
      else:
        with closing(verify(mode,'missing','Không thấy sai lệch',use=False)) as w:
          data=list(w['B01a'].values)[1:]
          assert len(data)==22 and all(row[0]=='Khớp' for row in data)
    # Independently calculated: A owes 60m at opening, pays 30m in advance at close;
    # B pays 22m in advance at opening, owes 90m at close. Netting masks four cells.
    for option in ('gross','net','missing','hidden','dup','balance-missing','period','disabled'):
      net=option in ('net','disabled')
      wf=load_workbook(d/'supplier-gross.xlsx');sh=wf['01']
      sh['G7']='ĐƠN VỊ TEST GIẢ LẬP';sh['G8']='0123456701';sh['J3']='Tại ngày 31 tháng 12 năm 2025'
      for col,cash,debit,credit,equity in [('W',120,60,22,158),('R',195,90,30,255)]:
        vals=[(40,cash),(46,debit-credit if net else debit),(47,debit-credit if net else debit),
              (66,cash+debit-(credit if net else 0)),(68,0 if net else credit),(70,0 if net else credit),
              (79,equity),(80,equity),(87,equity+(0 if net else credit))]
        for i in range(40,88):
          if type(sh['N'+str(i)].value) is int:sh[col+str(i)]=0
        for i,value in vals:sh[col+str(i)]=value*m
      bf=d/('customers-b01-'+option+'.xlsx');wf.save(bf);wf.close()
      ef=bank(d,'customers-evidence-'+option)
      if option!='missing':
        w=load_workbook(ef);sh=w.create_sheet('SoDoiChieu131')
        sh.append(['mst','tu_ngay','den_ngay','che_do','tien_te','tai_khoan','ma_kh','no_dau','co_dau','no_cuoi','co_cuoi','tham_chieu_so','nguoi_ra_soat'])
        scope=['0123456701','2025-01-01','2025-12-31','TT133','VND','131']
        sh.append([*scope,'000A',60*m,0,0,30*m,'SC-131-A','RA1'])
        sh.append([*scope,'000B',0,22*m,90*m,0,'SC-131-B','RA1'])
        if option=='hidden':sh.sheet_state='hidden'
        if option=='dup':sh['G3']='000a'
        if option=='balance-missing':sh['I2']=None
        if option=='period':sh['B2']='2024-01-01'
        w.save(ef);w.close()
      f('b01').set_input_files(bf);f('nkc').set_input_files(j);f('evidence').set_input_files(ef)
      expect(f('save')).to_be_disabled()
      expect(f('with-131')).not_to_be_checked()
      if option=='gross':page.get_by_text('So số dư khách hàng TK 131 (tùy chọn)',exact=True).click()
      f('with-131').set_checked(option!='disabled');f('confirm').check();f('run').click()
      note={'gross':'Không thấy sai lệch','net':'Có 4 sai lệch','disabled':'Không thấy sai lệch',
            'hidden':'phải hiển thị','missing':'cần 1–1.000','dup':'không hợp lệ hoặc trùng',
            'balance-missing':'cần số nguyên','period':'cùng MST'}[option]
      expect(f('status')).to_contain_text(note)
      if option not in ('gross','net','disabled'):
        expect(f('save')).to_be_disabled()
        continue
      with page.expect_download() as dl:f('save').click()
      with closing(load_workbook(BytesIO(dl.value.path().read_bytes()),read_only=True,data_only=True)) as w:
        assert all(r[0]=='Khớp' for r in list(w['B01a'].values)[1:])
        if option=='disabled':
          assert 'B01aDoiChieu131' not in w
          expect(f('result')).to_contain_text('[131]/[312] chưa đối chiếu')
          continue
        vals=list(w['B01aDoiChieu131'].values)[1:]
        assert tuple(r[3] for r in vals)==(60*m,22*m,90*m,30*m)
        assert tuple(r[4] for r in vals)==((-22*m,-22*m,-30*m,-30*m) if net else (0,0,0,0))
        assert [r[5].split()[0] for r in vals]==['01!W47','01!W70','01!R47','01!R70']
        assert [r[:2] for r in list(w['NguonTK131'].values)[1:]]==[('SoDoiChieu131!2','000A'),('SoDoiChieu131!3','000B')]
    f('with-131').check()
    with page.expect_download() as dl:f('blank').click()
    with closing(load_workbook(BytesIO(dl.value.path().read_bytes()),read_only=True)) as w:
      assert [r[6] for r in w['SoDoiChieu131'].values]==['ma_kh']
    assert not faults and not outside,(faults,outside)
    b.close()
    print('32 browser cases, including 9 for TK 131; 13 Excel workbooks re-read')
finally:
  srv.shutdown()
