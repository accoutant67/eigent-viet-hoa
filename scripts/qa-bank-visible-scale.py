"""Synthetic XLSX browser test; no credentials or live account."""
import io
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

candidate, chrome = (Path(v).resolve() for v in sys.argv[1:3])
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass
def make(folder, name, amount, number, side):
    p=folder/(name+'.xlsx');w=Workbook();s=w.active
    s.append(['id','loai' if side=='balance' else 'tham_chieu','so_tien'])
    s.append(['00007'+side,'VAO' if side=='balance' else '00009',amount])
    s['C2'].number_format=number;w.save(p)
    loaded=load_workbook(p).active['C2']
    assert (loaded.value,loaded.number_format)==(amount,number)
    return p

server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=candidate))
Thread(target=server.serve_forever,daemon=True).start()
root=f'http://127.0.0.1:{server.server_port}'
baseline_mode='--baseline' in sys.argv[3:]
try:
    with TemporaryDirectory() as d,sync_playwright() as p:
        where=Path(d)
        browser=p.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
        page.goto(root+'/bank.html')
        el=lambda name:page.locator('#bank-'+name)
        has_balance_export=bool(el('balance-export').count())
        for lane,fmt,amount,visible in [('bank','#,##0,',12000,'12'),('invoice','0.0,,"M"',12000000,'12.0M'),('balance','[Blue]#,##0,',12000,'12')]:
            scaled=make(where,'scaled',amount,fmt,lane)
            shown=page.evaluate('([f,v])=>XLSX.SSF.format(f,v)',[fmt,amount])
            assert shown==visible,(fmt,amount,shown)
            if lane=='balance':
                el('balance-file').set_input_files(scaled)
                el('balance-start').fill('1000');el('balance-end').fill(str(1000+amount))
                el('balance-confirm').check();el('balance-run').click()
                status,out=el('balance-status'),el('balance-export')
            else:
                el('source').set_input_files(scaled if lane=='bank' else make(where,'bank',amount,'#,##0','bank'))
                el('invoices').set_input_files(scaled if lane=='invoice' else make(where,'invoice',amount,'#,##0','invoice'))
                el('confirm').check();el('run').click()
                status,out=el('status'),el('export')
            if baseline_mode:
                expect(status).to_contain_text('Khớp số học' if lane=='balance' else 'Tổng theo nhóm')
                if lane!='balance' or has_balance_export:
                    with page.expect_download() as result: out.click()
                    pre=load_workbook(io.BytesIO(Path(result.value.path()).read_bytes()),data_only=True)
                    assert (pre['So du sao ke']['B3'].value if lane=='balance'
                            else pre['Doi chieu']['G2'].value)==amount
                    print(lane,fmt,'raw',amount,'shown',shown,'silently exported raw')
                else:
                    expect(el('balance-result')).to_contain_text(f'Tiền vào: {amount:,}'.replace(',','.')+' VND')
                    print(lane,fmt,'raw',amount,'shown',shown,'silently used as matching balance')
                continue
            expect(status).to_contain_text('ô Excel C2',timeout=5500)
            expect(status).to_contain_text('nghìn/triệu')
            if lane!='balance' or has_balance_export: expect(out).to_be_disabled()
            else: expect(el('balance-result')).to_be_empty()
            print(lane,fmt,'raw',amount,'shown',shown,'blocked')
        # The display grouping comma and a quoted literal comma are not scaling.
        if not baseline_mode and has_balance_export: expect(el('balance-export')).to_be_disabled()
        el('balance-file').set_input_files(make(where,'balance_control',12000,'#,##0','balance'))
        el('balance-confirm').check();el('balance-run').click()
        expect(el('balance-status')).to_contain_text('Khớp số học')
        if has_balance_export:
            with page.expect_download() as result: el('balance-export').click()
            export=load_workbook(io.BytesIO(Path(result.value.path()).read_bytes()),data_only=True)
            vals=list(export['So du sao ke'].values)
            assert [r[1] for r in vals[1:8]]==[1000,12000,0,0,13000,13000,0],vals
            assert export['So du sao ke']['B3'].border.left.style=='thin'
        else:
            expect(el('balance-result')).to_contain_text('Cuối kỳ tính lại: 13.000 VND')
            expect(el('balance-result')).to_contain_text('Chênh lệch (theo sao kê trừ tính lại): 0 VND')
        el('source').set_input_files(make(where,'ordinary_bank',12000,'#,##0" VND"','bank'))
        el('invoices').set_input_files(make(where,'ordinary_invoice',12000,'#,##0","','invoice'))
        el('confirm').check();el('run').click()
        expect(el('export')).to_be_enabled()
        with page.expect_download() as result: el('export').click()
        export=load_workbook(io.BytesIO(Path(result.value.path()).read_bytes()),data_only=True)
        vals=list(export['Doi chieu'].values)
        assert [r[6] for r in vals[1:]]==[12000,12000],vals
        assert all(r[1]=='Khớp 1–1' for r in vals[1:])
        assert export['Doi chieu']['G2'].border.left.style=='thin'
        browser.close()
        print('Reopened reconciliation workbook: two exact 12,000 rows, frame retained. Balance verified '+('in reopened XLSX' if has_balance_export else 'in DOM')+': 1,000 + 12,000 = 13,000.')
finally:
    server.shutdown()
