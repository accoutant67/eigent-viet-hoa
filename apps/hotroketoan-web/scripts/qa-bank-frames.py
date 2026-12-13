"""Use the web buttons and re-open all framed bank Excel outputs."""
from io import BytesIO
from pathlib import Path
import os
import sys
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),
                               args=['--no-sandbox','--single-process','--disable-gpu'])
    page = browser.new_page(viewport={'width':390,'height':820},accept_downloads=True)
    page.goto(sys.argv[1]+'/bank.html')
    def download(key):
        with page.expect_download() as capture:
            page.locator('#'+key).click()
        d=capture.value
        assert d.suggested_filename.endswith('.xlsx')
        return load_workbook(BytesIO(Path(d.path()).read_bytes()))
    def inputs(key, sheet, headers, rows):
        w=download(key)
        assert w.sheetnames == [sheet]
        s=w.active
        assert s.freeze_panes=='A2' and s['A1'].fill.fgColor.rgb=='FF17466D'
        assert (s.max_row,s.max_column)==(25,3)
        assert [c.value for c in s[1]]==headers
        assert all(c.value in ('',None) for row in s.iter_rows(min_row=2) for c in row)
        assert s['A2'].number_format=='@' and s['C25'].border.right.style=='thin'
        for i,row in enumerate(rows,2):
            for j,x in enumerate(row,1):
                s.cell(i,j).value=x
        raw=BytesIO();w.save(raw)
        return {'name':'bai-thu.xlsx','mimeType':MIME,'buffer':raw.getvalue()}
    keys=['id','tham_chieu','so_tien']
    receipts=inputs('bank-xlsx-source','Sao ke',keys,[('0001','0007',100000),('0002','0099',11000)])
    debts=inputs('bank-xlsx-invoices','Cong no',keys,[('0003','0007',100000),('0004','0099',12000)])
    page.locator('#bank-source').set_input_files(receipts)
    page.locator('#bank-invoices').set_input_files(debts)
    page.locator('#bank-confirm').check()
    page.locator('#bank-run').click()
    expect(page.locator('#bank-export')).to_be_enabled()
    report=download('bank-export')['Doi chieu']
    assert report.freeze_panes=='A2' and report.auto_filter.ref=='A1:G5'
    assert report['A1'].fill.fgColor.rgb=='FF17466D' and report['G5'].border.bottom.style=='thin'
    by={r[5]:r for r in list(report.values)[1:]}
    assert [(k,by[k][2],by[k][4],int(by[k][6])) for k in sorted(by)] == [
      ('0001','0007',2,100000),('0002','0099',3,11000),('0003','0007',2,100000),('0004','0099',3,12000)]
    assert by['0001'][1]==by['0003'][1] and by['0002'][1]==by['0004'][1]
    assert by['0001'][1]!=by['0002'][1] and int(by['0004'][6])-int(by['0002'][6])==1000
    print('Bank framing: 3 templates; preserved 0-padded IDs, rows and exact 1,000 VND mismatch.')
    bal=inputs('bank-balance-download','Kiem so du',['id','loai','so_tien'],
               [('0001','VAO',45000),('0002','RA',20000),('0003','PHI',3000)])
    page.locator('#bank-balance-start').fill('100000')
    page.locator('#bank-balance-end').fill('122000')
    page.locator('#bank-balance-file').set_input_files(bal)
    page.locator('#bank-balance-confirm').check()
    page.locator('#bank-balance-run').click()
    expect(page.locator('#bank-balance-status')).to_contain_text('Khớp số học')
    assert '122.000' in page.locator('#bank-balance-result').inner_text()
    print('Bank balance: imported framed template; 100,000 + 45,000 − 20,000 − 3,000 = 122,000 VND.')
