"""Compare two years of native TT133 B02 profit to independently reviewed source lines."""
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
here=stage.parent/'tests'
patched='--baseline' not in argv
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
    t=w.create_sheet('SoDoiChieuB02')
    t.append(['mst','nam','che_do','tien_te','ma_b02','so_vnd','tham_chieu_so','nguoi_ra_soat'])
    # Source oracle created separately, never read from the generated B02 workbook.
    codes=('01','02','11','21','22','23','24','31','32','51')
    for year,vals in [('2025',[100,4,65,3,10,3,11,3,9,-2]),('2024',[80,5,61,0,2,0,4,1,4,1])]:
      for code,v in zip(codes,vals):
        if code=='32' and (mode=='partial' or mode=='missing' and year=='2024'):continue
        delta=int(code=='21' and year=='2025' and mode=='mutate')
        t.append(['0123456701',year,'TT133','VND',code,v*m+delta,'S-'+year+'-'+code,'KS1'])
    f=d/(name+'.xlsx');w.save(f);return f

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}'
try:
 with TemporaryDirectory() as tmp, sync_playwright() as p:
    d=Path(tmp)
    run(['node',str(here/'b01a-bundle-fixture.cjs'),str(stage/'mst-vendor/xlsx.full.min.js'),str(blank),str(d)],check=True)
    journal=nkc(d,'journal')
    cases={x:bank(d,x,x) for x in ('base','partial','missing','mutate')}
    browser=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':840})
    faults=[];outside=[]
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
    want={2025:{'30':13*m,'40':-6*m,'50':7*m,'60':9*m},2024:{'30':8*m,'40':-3*m,'50':5*m,'60':4*m}}
    for mode,src in [('base','b02-tax-reviewed'),('base','b02-tax-sign-lost'),('mutate','b02-tax-reviewed'),('partial','b02-tax-reviewed'),('missing','b02-tax-reviewed')]:
      page.goto(url+'/kiem-bo-raw.html')
      f=lambda x:page.locator('#raw-'+x)
      f('b01').set_input_files(d/(src+'.xlsx'));f('nkc').set_input_files(journal);f('evidence').set_input_files(cases[mode])
      f('with-b02').check()
      page.get_by_text('So doanh thu và giá vốn B02 với sổ (tùy chọn)',exact=True).click()
      f('b02-ledger').check();f('confirm').check();f('run').click()
      if mode=='missing':
        expect(f('status')).to_contain_text('cần số từ sổ đã rà của cả hai năm')
        expect(f('save')).to_be_disabled();print('missing prior [32] blocked');continue
      expect(f('save')).to_be_enabled()
      if mode=='mutate' or src.endswith('sign-lost'):expect(f('status')).to_contain_text('sai lệch')
      else:expect(f('status')).to_contain_text('Không thấy sai lệch')
      with page.expect_download() as download:f('save').click()
      w=load_workbook(BytesIO(download.value.path().read_bytes()),read_only=True,data_only=True)
      checked={row[1]:row for row in list(w['B02DoiChieuSo'].values)[1:]}
      native={(r[0],r[4]):r[2] for r in list(w['B02Nguon'].values)[1:]}
      for yr in (2025,2024):
        for code,e in want[yr].items():
          k=f'{yr} · B02 [{code}]'
          if not patched or mode=='partial' and code!='30':
            assert k not in checked,(mode,k,checked.get(k));continue
          v=e+int(mode=='mutate' and yr==2025 and code!='40')
          observed=e-4*m if src.endswith('sign-lost') and yr==2025 and code=='60' else e
          a=checked[k]
          addr=('J' if yr==2025 else 'K')+{'30':'31','40':'34','50':'35','60':'37'}[code]
          assert a[2:5]==(observed,v,observed-v) and a[5].startswith('01-1!'+addr+' · '),(mode,k,a)
          assert f'S-{yr}-23' not in a[5],(mode,k,a)
          if yr==2025:assert native[(code,'01-1!'+addr)]==observed
      assert '2025 · B02 [23]' in checked
      w.close();print(mode,src,len(checked),'checks, reopened XLSX')
    assert not faults and not outside,(faults,outside)
    browser.close()
finally:
 srv.shutdown();srv.server_close()
