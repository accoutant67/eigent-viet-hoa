"""Synthetic only. Run qa-kk-2025-fixtures.cjs first. Serve dist on loopback."""
import hashlib
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

HEAD='period entity_ref source_ref allocation ct_16 ct_17 ct_19 ct_20 ct_22 ct_23 ct_24 ct_25 ct_25_1 ct_27 ct_28 ct_30 ct_31 ct_32'.split()
# Independent invented ledger: two residents (contracts), one non-resident.
LEDGER=[('res',30_000_000,30_000_000,1_500_000),('res',12_000_000,0,0),('non',8_000_000,8_000_000,1_600_000)]


def synthetic_source(p,key,missing=False):
    by=lambda group, i: sum(x[i] for x in LEDGER if x[0]==group)
    w=Workbook();s=w.active;s.append(HEAD)
    fields=[key,'0001','SO-KHAU-TRU-GIA','NO',len(LEDGER),2,1,1,by('res',1),by('non',1),0,0,0,by('res',2),by('non',2),by('res',3),by('non',3),None if missing else 0]
    s.append(fields)
    w.save(p)


def run(url,fixtures,d):
    manifests={name:hashlib.sha256((fixtures/name).read_bytes()).hexdigest() for name in ('main-Q.xls','main-M.xlsx','off-Q.xls')}
    q,m,missing=[d/n for n in ['source-Q.xlsx','source-M.xlsx','missing.xlsx']]
    synthetic_source(q,'2025-Q1');synthetic_source(m,'2025-M03');synthetic_source(missing,'2025-Q1',True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-gpu','--single-process'])
        page=browser.new_page(viewport={'width':390,'height':840},accept_downloads=True)
        errors=[];outside=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:outside.append(r.url) if not r.url.startswith(url+'/') else None)
        page.goto(url+'/kk-2025.html')
        pack=page.locator('#kk-form');source=page.locator('#kk-source');confirm=page.locator('#kk-confirm')
        chooser=page.locator('#kk-period');run=page.locator('#kk-run');out=page.locator('#kk-export');status=page.locator('#kk-status')
        def compare():
            confirm.check();run.click()
        def reopen(key):
            with page.expect_download() as result:
                out.click()
            assert result.value.suggested_filename.endswith(key+'.xlsx')
            target=d/('output-'+key+'.xlsx');result.value.save_as(target)
            w=load_workbook(target,data_only=True)
            assert w.sheetnames==['Pham vi','Chi tieu']
            rows=list(w['Chi tieu'].values)[1:]
            assert len(rows)==18 and dict(w['Pham vi'].values)['Mã đơn vị đã so']=='0001'
            return {x[0]:x[1:] for x in rows}
        chooser.select_option('2025-Q1');pack.set_input_files(fixtures/'main-Q.xls');source.set_input_files(q)
        compare();expect(status).to_contain_text('Khớp · 18')
        allq=reopen('2025-Q1')
        assert allq['18']==('U40',2,2,0) and allq['21']==('U43',50_000_000,50_000_000,0)
        assert allq['26']==('U49',38_000_000,38_000_000,0) and allq['29']==('U52',3_100_000,3_100_000,0)
        pack.set_input_files(fixtures/'off-Q.xls');expect(out).to_be_disabled();expect(confirm).not_to_be_checked()
        compare();expect(status).to_contain_text('Không khớp')
        assert reopen('2025-Q1')['29']==('U52',3_100_000,3_099_999,-1)
        source.set_input_files(missing);compare();expect(status).to_contain_text('thiếu');expect(out).to_be_disabled()
        chooser.select_option('2025-M03');source.set_input_files(m);compare();expect(status).to_contain_text('Kỳ của khung');expect(out).to_be_disabled()
        pack.set_input_files(fixtures/'main-M.xlsx');compare();expect(status).to_contain_text('Khớp · 18')
        assert reopen('2025-M03')==allq
        assert not errors and not outside, (errors,outside)
        browser.close()
    assert all(hashlib.sha256((fixtures/n).read_bytes()).hexdigest()==v for n,v in manifests.items())
    print('PASS: Q1 same indicators, March separate .xlsx, one-dong mismatch, missing/wrong period, three browser XLSX reopened, original files untouched')


if __name__=='__main__':
    with TemporaryDirectory() as t:
        run(sys.argv[1].rstrip('/'),Path(sys.argv[2]),Path(t))
