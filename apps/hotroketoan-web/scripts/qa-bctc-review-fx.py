"""Actual browser downloads/reimport with independent VND arithmetic. No client data."""
from functools import partial
from datetime import date
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright

stage, chrome = map(Path, argv[1:3])
legacy=len(argv)>3 and argv[3]=="baseline"
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass
server = ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=stage.resolve()))
Thread(target=server.serve_forever,daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}'

spec = {
    'TamDoiChieu':('ma','dau_ky','cuoi_ky'),
    'NhatKy':('ngay','chung_tu','dong','tk_no','tk_co','so_tien','ma_sao_ke'),
    'SoDu':('dau_ky','cuoi_ky'),
    'SaoKe':('ngay','ma_sao_ke','chieu','so_tien'),
    'PhamVi':('don_vi','tu_ngay','den_ngay','tien_te','ma_tai_khoan_ngan_hang','tk_nhat_ky'),
}
names = {'report':['TamDoiChieu','PhamVi'],'journal':['NhatKy','PhamVi'],'bank':['SoDu','SaoKe','PhamVi']}
codes = ['TAI_SAN','NO_PHAI_TRA','VON_CHU','TIEN_VA_TUONG_DUONG','TIEN_GUI_TK_KIEM']

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=str(chrome.resolve()),args=['--no-sandbox','--single-process','--disable-gpu'])
    page=b.new_page(accept_downloads=True,viewport={'width':390,'height':830})
    errors, outside=[],[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda x:outside.append(x.url) if not x.url.startswith(url+'/') else None)
    page.goto(url+'/kiem-bctc.html')
    f=lambda id:page.locator('#'+id)
    def download(id):
        with page.expect_download(timeout=5000) as dl:
            f(id).click()
        return load_workbook(BytesIO(dl.value.path().read_bytes()))
    wb={kind:download(kind+'-blank') for kind in names}
    def setrow(sh,i,values):
        for col,value in enumerate(values,1):
            sh.cell(i,col).value=value
    for kind,w in wb.items():
        assert w.sheetnames==names[kind]
        for sh in w:
            assert tuple(c.value for c in sh[1])==spec[sh.title]
            assert sh['A1'].fill.fgColor.rgb.endswith('17466D')
            assert sh['B2'].border.bottom.style=='thin'
            assert all(c.value is None for row in sh.iter_rows(min_row=2) for c in row
                       if not(sh.title=='TamDoiChieu' and c.column==1))
            assert all(c.data_type!='f' for row in sh for c in row)
        assert all(c.number_format=='@' for c in w['PhamVi'][2])
        setrow(w['PhamVi'],2,['00042','2025-01-01','2025-12-31','VND','00128','1121'])
    bank=wb['bank'];journal=wb['journal']['NhatKy'];balance=wb['report']['TamDoiChieu']
    assert [balance.cell(i,1).value for i in range(2,7)]==codes
    assert bank['SaoKe'].freeze_panes=='A2' and journal.freeze_panes=='A2'
    assert bank['SaoKe']['D25'].border.bottom.style=='thin'
    assert bank['SaoKe']['B25'].number_format=='@' and bank['SaoKe']['D25'].number_format=='0'
    assert journal['B2'].number_format=='@' and journal['C2'].number_format=='0'
    # Independent: bank opening 100k + 45k receipt = 145k. Other cash is 80k.
    for i,(start,end) in enumerate([(300000,345000),(0,0),(300000,345000),(180000,225000),(100000,145000)],2):
        balance.cell(i,2,start);balance.cell(i,3,end)
    setrow(bank['SoDu'],2,[100000,145000])
    setrow(bank['SaoKe'],7,['2025-09-16','0007','VAO',45000])
    setrow(journal,5,['2025-09-16','00042',1,'1121','131',45000,'0007'])
    def run():
        for kind,w in wb.items():
            data=BytesIO()
            w.save(data)
            f(kind+'-file').set_input_files(dict(name=kind+'.xlsx',mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=data.getvalue()))
        f('scope-confirm').check()
        f('check-run').click()
    run()
    expect(f('check-status')).to_contain_text('Không thấy sai lệch')
    w=download('check-save')
    assert w.sheetnames==['PhamVi','TongHoa','GiaoDich']
    for sh in w:
        assert sh['A1'].fill.fgColor.rgb.endswith('17466D') and sh['A2'].border.right.style=='thin'
        assert sh.freeze_panes=='A2'
    detail=w['GiaoDich']
    assert detail.auto_filter.ref=='A1:J2'
    assert detail['A2'].value=='0007' and detail['A2'].data_type=='s'
    assert 'dòng 5' in detail['C2'].value and 'dòng 7' in detail['G2'].value
    assert (detail['F2'].value,detail['J2'].value)==(45000,45000)
    assert w['TongHoa']['E2'].value==0 and w['TongHoa']['E2'].data_type=='n'
    for sh,addr,fmt in [
        (balance,'C6','[$USD-409]#,##0'),
        (journal,'F5','#,##0" EUR"'),
        (bank['SaoKe'],'D7','[$¥-411]#,##0'),
        (bank['SoDu'],'B2','#,##0" GBP"')]:
        prior=sh[addr].number_format
        sh[addr].number_format=fmt
        run()
        if legacy:
            expect(f('check-status')).to_contain_text('Không thấy sai lệch')
            assert download('check-save')['GiaoDich']['J2'].value==45000
        else:
            expect(f('check-status')).to_contain_text(sh.title+'!'+addr)
            expect(f('check-status')).to_contain_text('ngoại tệ')
            expect(f('check-save')).to_be_disabled()
        sh[addr].number_format=prior
    if not legacy:
        journal['F5'].number_format='[$VND-42A]#,##0'
        bank['SaoKe']['D7'].number_format='#,##0" ₫"'
        run()
        expect(f('check-status')).to_contain_text('Không thấy sai lệch')
        assert download('check-save')['GiaoDich']['J2'].value==45000
    bank['SaoKe']['D7']=45001
    run()
    expect(f('check-status')).to_contain_text('3 sai lệch')
    mismatch=download('check-save')['GiaoDich']
    assert (mismatch['B2'].value,mismatch['J2'].value)==('Lệch số tiền',45001)
    bank['SoDu']['B2']=None
    run()
    expect(f('check-status')).to_contain_text('cần số VND nguyên')
    expect(f('check-save')).to_be_disabled()
    bank['SoDu']['B2']=145000
    bank['SaoKe']['A7']=date(2025,9,16)
    run()
    expect(f('check-status')).to_contain_text('SaoKe!A7')
    expect(f('check-save')).to_be_disabled()
    for row in [bank['SaoKe'][7],journal[5]]:
        for c in row:
            c.value=None
    bank['SoDu']['B2']=100000
    for i in range(2,7):
        balance.cell(i,3).value=balance.cell(i,2).value
    run()
    expect(f('check-status')).to_contain_text('Không thấy sai lệch')
    assert 'Không có giao dịch' in download('check-save')['GiaoDich']['B2'].value
    assert not errors and not outside,(errors,outside)
    b.close()
server.shutdown()
print('Baseline: 4 explicitly foreign-formatted cells falsely reconcile as VND.' if legacy else '4 foreign money cells held with exact address; VND 45,000 and code 0007 preserved; discrepancy, blank/date and frame controls pass.')
