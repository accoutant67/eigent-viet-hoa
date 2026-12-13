"""Synthetic only. Serve dist on loopback, then run with Python Playwright and openpyxl."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
import sys
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

HEAD = ['entity', 'regime', 'scope', 'start', 'end', 'ref']
SCOPE = ['Đơn vị giả lập 09:00', 'Mô phỏng TT133', 'Báo cáo riêng', '2025-01-01', '2025-12-31']
CHECKED = '#closing-reviewed'


def book(path, ref, header, rows):
    w = Workbook()
    w.active.append(HEAD + header)
    for row in rows:
        w.active.append(SCOPE + [ref] + row)
    w.save(path)
    return path


def check(url, root):
    b02 = book(root/'b02.xlsx', 'REPORT-GIA', ['result_account', 'retained_account', 'profit_after_tax'], [['0911','04212',360_000_000]])
    journal_cols = ['kind', 'id', 'date', 'debit', 'credit', 'amount']
    def journal(name, amount=160_000_000, ref='LEDGER-GIA'):
        return book(root/name, ref, journal_cols, [
            ['POSTED','0007','2025-12-31','0911','04212',200_000_000],
            ['POSTED','0008','2025-12-31','0911','04212',amount],
        ])
    ok = journal('posted.xlsx')
    bad = journal('off-by-one.xlsx', 159_999_999)
    formula = journal('formula.xlsx', '=160000000')
    same_ref = journal('same-ref.xlsx', ref='REPORT-GIA')
    balance = book(root/'balance.xlsx','BALANCE-GIA',['account','ending_debit','ending_credit'],[['0911',0,0]])
    nonzero = book(root/'nonzero.xlsx','BALANCE-GIA',['account','ending_debit','ending_credit'],[['0911',1,1]])
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox','--disable-gpu','--single-process'])
        pg = browser.new_page(viewport={'width':390,'height':844}, accept_downloads=True)
        errors, external = [], []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('request', lambda r: external.append(r.url) if not r.url.startswith(url.rstrip('/')+'/') else None)
        pg.goto(url.rstrip('/')+'/bctc.html#ket-chuyen')
        save = pg.locator('#closing-save')
        status = pg.locator('#closing-status')
        issues = pg.locator('#closing-issues')
        def setfile(kind,path):
            pg.locator('#closing-'+kind).set_input_files(path)
            expect(save).to_be_disabled()
            expect(pg.locator(CHECKED)).not_to_be_checked()
        def compare():
            pg.locator(CHECKED).check()
            pg.locator('#closing-run').click()
        for kind,path in [('b02',b02),('postings',ok),('balance',balance)]:
            setfile(kind,path)
        compare()
        expect(status).to_contain_text('Khớp nội bộ')
        with pg.expect_download() as d:
            save.click()
        assert d.value.suggested_filename == 'SOAT_KET_CHUYEN_NOI_BO.xlsx'
        downloaded = root/"downloaded.xlsx"
        d.value.save_as(downloaded)
        w=load_workbook(downloaded, data_only=True)
        assert w.sheetnames == ['Doi chieu','Dong ket chuyen']
        totals = dict(w['Doi chieu'].values)
        assert [totals[k] for k in ['B02 (VND)','Đã kết chuyển (VND)','Lệch (VND)','Dư Nợ cuối (VND)','Dư Có cuối (VND)']] == [360_000_000,360_000_000,0,0,0]
        assert [totals[k] for k in ['Nguồn B02','Nguồn nhật ký','Nguồn số dư']] == ['REPORT-GIA','LEDGER-GIA','BALANCE-GIA']
        assert list(w['Dong ket chuyen'].values)[1:] == [
            ('0007','2025-12-31','0911','04212',200_000_000,200_000_000),
            ('0008','2025-12-31','0911','04212',160_000_000,160_000_000)]
        setfile('postings',bad)
        pg.locator('#closing-run').click()
        expect(status).to_contain_text('Cần xác nhận')
        compare()
        expect(issues).to_contain_text('không khớp lợi nhuận')
        expect(save).to_be_disabled()
        setfile('postings',formula); compare()
        expect(status).to_contain_text('ô công thức')
        expect(save).to_be_disabled()
        setfile('postings',same_ref); compare()
        expect(issues).to_contain_text('tham chiếu riêng')
        expect(save).to_be_disabled()
        setfile('postings',ok); setfile('balance',nonzero); compare()
        expect(issues).to_contain_text('không bù trừ')
        expect(save).to_be_disabled()
        assert not errors and not external, (errors,external)
        browser.close()
    print('Chromium 390px: reopen workbook, exact VND/text IDs, stale confirmation, 1 VND delta, formula, repeated reference, no-netting: pass')


if __name__ == '__main__':
    with TemporaryDirectory() as root:
        check(sys.argv[1], Path(root))
