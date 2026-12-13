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
mode=argv[3] if len(argv)>3 else 'patched'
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
    def set_bal(end_values):
        for row,(a,z) in enumerate(end_values,2):
            balance.cell(row,2).value=a
            balance.cell(row,3).value=z
    def scope(key):
        for kind in wb: wb[kind]['PhamVi']['F2']=key
    def status(s):
        expect(f('check-status')).to_contain_text(s)
    def hold(address):
        status(address)
        status('mã tổng hợp 112')
        expect(f('check-save')).to_be_disabled()
    def detail(code, jval, bval, decision):
        ws=download('check-save')['GiaoDich']
        assert ws.max_row==2
        vals=tuple(ws[c].value for c in ('A2','B2','F2','J2'))
        assert vals==(code,decision,jval,bval), vals
        assert ws['A2'].data_type=='s' and ws['F2'].data_type=='n'
    set_bal(clean)
    scope('112'); journal['D5']='112'
    # Root is genuinely the legacy isolated account; root-only rows must not be refused.
    run()
    if mode=='old_review':
        status('PhamVi!F2')
        status('112 là tài khoản tổng hợp')
        expect(f('check-save')).to_be_disabled()
        print('RED old review: genuine root-only 112 case blocked')
    else:
        status('Không thấy sai lệch')
        detail('0007',45000,45000,'Khớp 1–1')
        bank['SaoKe']['D7']=45001
        run()
        status('3 sai lệch')
        detail('0007',45000,45001,'Lệch số tiền')
        bank['SaoKe']['D7']=45000
        print('Root-only receipt 45,000 passes; one-dong source change remains a variance.')

    # Descendant row exists, no code because old UI would discard it outside exact 112.
    journal['D5']='1121'; journal['G5']=None
    for cell in bank['SaoKe'][7]: cell.value=None
    bank['SoDu']['B2']=100000
    set_bal([(v,v) for v,_ in clean])
    assert 100000+45000==145000
    run()
    if mode=='old_public':
        status('Không thấy sai lệch')
        assert 'Không có giao dịch' in download('check-save')['GiaoDich']['B2'].value
        print('RED old public: missing 45,000 descendant receipt falsely clean')
    elif mode=='old_review':
        status('PhamVi!F2')
    else:
        hold('NhatKy!D5 (1121)')
        # Second variant: exact root receipt present and a descendant debit would be discarded;
        # row gaps must preserve the real cell coordinate.
        journal['D5']='112'; journal['G5']='0007'
        setrow(journal,11,['2025-09-17','00043',1,'642','1122',8000,None])
        setrow(bank['SaoKe'],7,['2025-09-16','0007','VAO',45000])
        bank['SoDu']['B2']=145000
        set_bal(clean)
        run()
        hold('NhatKy!E11 (1122)')
        # Prefix match only 112 group; we do not classify root for another selected detail.
        scope('1121')
        journal['D5']='1121'
        run()
        status('Không thấy sai lệch')
        detail('0007',45000,45000,'Khớp 1–1')
        # If omitted receipt now belongs to selected detail, still flag instead of refusing scope.
        for cell in bank['SaoKe'][7]: cell.value=None
        bank['SoDu']['B2']=100000
        set_bal([(v,v) for v,_ in clean])
        run()
        status('sai lệch')
        detail('0007',45000,None,'Thiếu trong sao kê')
        print('PATCH: descendant and mixed 112 blocked at actual cells; 1121 excludes separate 1122; missing selected receipt detected.')
    assert not outside and not errors,(outside,errors)
    b.close()
server.shutdown()
