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
legacy=len(argv)>3 and argv[3]=='baseline'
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



    clean=[(300000,300000),(0,0),(300000,300000),(180000,225000),(100000,145000)]
    def set_bal(vals):
        for row,(a,z) in enumerate(vals,2):
            balance.cell(row,2).value=a
            balance.cell(row,3).value=z
    def scope(key):
        for kind in wb: wb[kind]['PhamVi']['F2']=key
    def status(s): expect(f('check-status')).to_contain_text(s)
    def hold(address):
        status(address)
        status('112 chưa xác định thuộc sao kê nào')
        expect(f('check-save')).to_be_disabled()
    def assert_match(amount):
        status('Không thấy sai lệch')
        w=download('check-save')
        ws=w['GiaoDich']
        assert ws.max_row==2
        assert tuple(ws[c].value for c in ('A2','B2','F2','J2'))==('0007','Khớp 1–1',amount,amount)
        assert ws['A2'].data_type=='s' and ws['F2'].data_type=='n' and ws['J2'].data_type=='n'
    set_bal(clean)
    scope('1121')
    run()
    assert_match(45000)
    # Explicit other account 1122 is correctly out of scope; do not generalize to family.
    other=['2025-09-17','00043',1,'642','1122',8000,None]
    setrow(journal,11,other)
    run()
    assert_match(45000)
    # Generic 112 differs from the prior control only by account code: affiliation is no longer proven.
    # If underlying voucher indeed belongs to bank 1121 (fixture oracle), close is 137k, not 145k.
    journal['E11']='112'
    assert 100000+45000-8000==137000
    run()
    if legacy:
        assert_match(45000)
        print('RED: 1121 erroneously clean; undifferentiated 112/8,000 at E11 omitted, fixture true close 137,000.')
    else:
        hold('NhatKy!E11 (112)')
    # Symmetric deposit with an unspecified root on the debit side.
    setrow(journal,11,['2025-09-17','00043',1,'112','131',8000,None])
    assert 100000+45000+8000==153000
    run()
    if legacy:
        assert_match(45000)
        print('RED: debit 112/8,000 at D11 also omitted.')
    else:
        hold('NhatKy!D11 (112)')
        print('PATCH: scope 1121 holds at E11 and D11; no export or attribution.')
    # Credit-root -> debit-detail on one row: matching the 1121 leg alone does not validate the scope.
    setrow(journal,11,[None]*7)
    journal['E5']='112'
    run()
    if legacy:
        assert_match(45000)
        print('RED: 1121 report accepts a root-versus-detail pair without resolving which bank the 112 leg is.')
    else:
        hold('NhatKy!E5 (112)')
        print('PATCH: scope 1121 holds same-row root-versus-detail at E5.')
    journal['E5']='131'
    # Same selected statement and valid legacy isolated 112 in the journal.
    scope('112');journal['D5']='112'
    run()
    assert_match(45000)
    bank['SaoKe']['D7']=45001
    run()
    status('3 sai lệch')
    ws=download('check-save')['GiaoDich']
    assert (ws['B2'].value,ws['J2'].value)==('Lệch số tiền',45001)
    bank['SaoKe']['D7']=45000
    # Keep original root-selection guard: if using 112 when there is a real detail, block.
    journal['D5']='1121'
    run()
    status('NhatKy!D5 (1121)')
    expect(f('check-save')).to_be_disabled()
    assert not outside and not errors,(outside,errors)
    print('REGRESSION: clean 1121, explicit 1122, isolated 112 and one-dong mismatch; root selecting detail retained; no network.')
    b.close()
server.shutdown()
