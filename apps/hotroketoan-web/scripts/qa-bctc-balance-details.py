"""A/B workbook detail reconciliation; requires three private sanitized synthetic frames."""
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright

origin, path, mode = sys.argv[1:]
assert mode in ('before','after')
samples = [next(Path(path).glob(f'0{i}-*.xlsx')) for i in range(1, 4)]
with TemporaryDirectory() as tmp, sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
                           args=['--no-sandbox','--single-process','--disable-gpu'])
    page = b.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    page.goto(origin.rstrip('/')+'/bctc-frame-trial.html')
    get = lambda name: page.locator('#frame-'+str(name))
    for i,f in enumerate(samples): get(i).set_input_files(f)
    def build():
        get('run').click()
        expect(get('status')).not_to_contain_text('Đang kiểm')
    def files_available():
        expect(get('status')).to_contain_text('Ba khung đúng')
        get('export').click()
        expect(page.get_by_role('button',name='XML (chưa xác minh)')).to_be_disabled()
        get('xlsx').click()
        expect(get('downloads').locator('a')).to_have_count(3)
    def values(i):
        with page.expect_download() as d:
            get('downloads').locator('a').nth(i).click()
        out = Path(tmp)/f'out-{i}.xlsx'
        d.value.save_as(out)
        key='xl/worksheets/sheet1.xml'
        with ZipFile(samples[i]) as src, ZipFile(out) as dst:
            assert set(src.namelist())==set(dst.namelist())
            assert all(src.read(n)==dst.read(n) for n in src.namelist() if n!=key)
        cell=load_workbook(out,data_only=True)['IN']
        form=load_workbook(out,data_only=False)['IN']
        return cell, form
    for point in ('opening','ending'):
        control = page.evaluate("""(point)=>{
          const saved=AnnualBookSample.input;
          window.restoreOpening=()=>{AnnualBookSample.input=saved;};
          AnnualBookSample.input=()=>{
            const a=saved();
            if(point==='opening'){
              a.accounts.find(x=>x.id==='156').debit='199999999';
              a.accounts.find(x=>x.id==='242').debit='1';
            }else{
              a.journal.push({id:'CT-TEST-RECLASS',date:'2025-12-29',phase:'regular',flow:null,cashCode:null,
                legs:[{account:'242',side:'D',amount:'1'},{account:'156',side:'C',amount:'1'}]});
            }
            return a;
          };
          const r=AnnualBook.build(AnnualBookSample.input());
          return [r.ok,r.totals.opening.assets,r.totals.ending.assets,r.income.pat,r.cash.ending].map(String);
        }""",point)
        assert control==['true','1800000000','2830000000','360000000','1390000000'], control
        build()
        if mode=='before':
            files_available()
            v,fx=values(0)
            assert [v[k].value for k in ['D26','E26','D29','E29','D64','E64']]==[
                249999999,199999999 if point=='opening' else 200000000,60000001,1 if point=='opening' else 0,2830000000,1800000000]
            assert fx['D64'].value=='=D11+D33'
            print('Before',point,'downloads wrong detail although both totals match.')
        else:
            expect(get('status')).to_contain_text(f"CĐKT 156 chưa khớp {'đầu kỳ' if point=='opening' else 'cuối kỳ'}")
            expect(get('export')).to_be_disabled()
            expect(get('downloads').locator('a')).to_have_count(0)
            print('After',point,'blocked.')
        page.evaluate('window.restoreOpening()')
    build()
    files_available()
    for i, mapping in enumerate((
        {'D26':250000000,'E26':200000000,'D29':60000000,'E29':0,'D64':2830000000,'E64':1800000000},
        {'D29':360000000}, {'D41':1390000000})):
        v,fx=values(i)
        assert {k:v[k].value for k in mapping}==mapping
        assert fx[['D64','D29','D41'][i]].data_type=='f'
    print('Correct control: all 3 Excel files reopened with matching values/formulas.')
    b.close()
