"""Synthetic 2025 TNDN internal review: real browser loads XLSX and reopens framed workbook."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright

base, candidate, chrome = (Path(p).resolve() for p in argv[1:4])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
def xlsx(unheaded=None, label=None):
    w=Workbook(); s=w.active; s.title='Nguon'
    s.append(['ngay','ma_ban_ghi','nhom',label,'so_tien','tham_chieu_chung_tu'])
    for row in [
        ['2025-01-01','0007','doanh_thu',None,90000000,'R01'],
        ['2025-01-02','CP','chi_phi',None,50000000,'R02'],
        ['2025-01-03','DC1','dieu_chinh_tang_da_xac_minh',unheaded,2000000,'R03'],
        ['2025-01-04','DC2','dieu_chinh_giam_da_xac_minh',None,1000000,'R04'],
        ['2025-01-05','LO','lo_duoc_chuyen_da_xac_minh',None,6000000,'R05'],
        ['2025-01-06','NOP','tam_nop_da_xac_minh',None,3000000,'R06'],
    ]: s.append(row)
    buf=BytesIO();w.save(buf)
    assert load_workbook(buf).active['D4'].value==unheaded
    return buf.getvalue()

server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=base))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        p=b.new_page(viewport={'width':390,'height':850},accept_downloads=True)
        url=f'http://127.0.0.1:{server.server_port}/tndn.html'
        p.goto(url)
        el=lambda k:p.locator('#tndn-'+k)
        def download(k):
            with p.expect_download() as d: el(k).click()
            w=load_workbook(BytesIO(d.value.path().read_bytes()))
            sh=w['KetQua']
            assert sh.freeze_panes=='A2' and sh['B2'].border.bottom.style=='thin'
            return sh
        def run(payload,want):
            el('year').fill('2025')
            el('file').set_input_files({'name':'nguon-test.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':payload})
            el('verify').check();el('run').click()
            expect(el('status')).to_contain_text(want)
            summary={r[0]:r[1] for r in download('summary').values}
            trace=list(download('trace').values)
            a='Kết quả kế toán từ nguồn đã rà';t='Chênh lệch sau điều chỉnh đã xác minh';l='Chênh lệch tham khảo sau lỗ đã xác minh'
            assert summary[a]==90000000-50000000
            return summary[t],summary[l],trace
        bad=xlsx(99000000)
        before=run(bad,'6 đã cộng · 0 cần rà')
        assert before[:2]==(41000000,35000000)
        p.route('**/tndn-core.js*',lambda route:route.fulfill(path=candidate))
        p.goto(url)
        after=run(bad,'5 đã cộng · 1 cần rà')
        assert after[:2]==(None,None)
        bad_row=next(r for r in after[2] if r[1]==4)
        assert bad_row[3]=='DC1' and 'COT_THIEU_TIEU_DE' in bad_row[-2] and 'D4' in bad_row[-1]
        ok=run(xlsx(),'6 đã cộng · 0 cần rà')
        assert ok[:2]==(41000000,35000000) and ok[2][1][3]=='0007'
        labelled=run(xlsx('đã rà','ghi_chu_noi_bo'),'6 đã cộng · 0 cần rà')
        assert labelled[:2]==ok[:2]
        b.close()
        print('Before 41,000,000 / 35,000,000; after D4 held, both derived cells blank; independent source 40,000,000 and both good controls preserved in actual framed XLSX.')
finally:
    server.shutdown()
