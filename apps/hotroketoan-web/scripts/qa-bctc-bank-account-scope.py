"""Reproduce ambiguous TK112 scope and verify named-account round-trip; synthetic only."""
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

    clean=[(300000,345000),(0,0),(300000,345000),(180000,225000),(100000,145000)]
    def set_balance(end_values):
        for row,(open_val,close_val) in enumerate(end_values,2):
            balance.cell(row,2).value=open_val
            balance.cell(row,3).value=close_val
    run()
    expect(f('check-status')).to_contain_text('Không thấy sai lệch')
    w=download('check-save')
    d=w['GiaoDich']
    assert [(d['A2'].value,d['F2'].value,d['J2'].value,d['F2'].data_type)]==[('0007',45000,45000,'n')]
    assert w['PhamVi']['B7'].value=='1121'
    # Receipt really exists in the same-period journal, but absent from truncated statement.
    # Clear its imported link because the total account has neither exact debit nor credit.
    for k in wb: wb[k]['PhamVi']['F2']='112'
    for cell in bank['SaoKe'][7]: cell.value=None
    journal['G5']=None
    bank['SoDu']['B2']=100000
    set_balance([(a,a) for a,_ in clean])
    assert 100000+45000==145000 and bank['SoDu']['B2'].value==100000
    run()
    if legacy:
        expect(f('check-status')).to_contain_text('Không thấy sai lệch')
        assert 'Không có giao dịch' in download('check-save')['GiaoDich']['B2'].value
        print('BASELINE: false clean; NhatKy!D5/F5 tracks 45,000 receipt on 1121 but falls outside root-only matching.')
    else:
        expect(f('check-status')).to_contain_text('PhamVi!F2')
        expect(f('check-status')).to_contain_text('112 là tài khoản tổng hợp')
        expect(f('check-save')).to_be_disabled()
        print('PATCH: aggregate 112 blocked at PhamVi!F2; no workbook exported.')
    if not legacy:
        # Blank preceding data rows are allowed; the diagnostic still points at the physical cell.
        for k in wb: wb[k]['PhamVi'].insert_rows(2)
        run()
        expect(f('check-status')).to_contain_text('PhamVi!F3')
        expect(f('check-save')).to_be_disabled()
        for k in wb: wb[k]['PhamVi'].delete_rows(2)
    # Correct scope but statement still missing transaction: do not infer or change the source.
    for k in wb: wb[k]['PhamVi']['F2']='1121'
    journal['G5']='0007'
    run()
    expect(f('check-status')).to_contain_text('sai lệch')
    assert 'Thiếu trong sao kê' in download('check-save')['GiaoDich']['B2'].value
    # An explicit bank-specific textual subcode and a second bank are kept distinct.
    for k in wb: wb[k]['PhamVi']['F2']='1121-NH01'
    journal['D5']='1121-NH01'
    setrow(journal,6,['2025-09-16','00043',1,'1121-NH02','131',8000,None])
    set_balance(clean)
    setrow(bank['SaoKe'],7,['2025-09-16','0007','VAO',45000])
    bank['SoDu']['B2']=145000
    run()
    expect(f('check-status')).to_contain_text('Không thấy sai lệch')
    d=download('check-save')['GiaoDich']
    assert d.max_row==2 and d['A2'].value=='0007' and d['J2'].value==45000
    assert not outside and not errors,(outside,errors)
    print('PASS: two legitimate scoped XLSX reopen, missing statement receipt stays a variance, no network.')
    b.close()
server.shutdown()
