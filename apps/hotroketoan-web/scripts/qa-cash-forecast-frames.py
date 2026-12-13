"""Chromium round trip using fictional VND amounts; no upload to any public host."""
from datetime import date
from io import BytesIO
import os
import sys
from openpyxl import load_workbook
from playwright.sync_api import sync_playwright, expect

def click_file(page, selector):
    with page.expect_download() as pending:
        page.locator(selector).click()
    return load_workbook(BytesIO(pending.value.path().read_bytes()))

def run(page, book, opening='1000'):
    f=BytesIO()
    book.save(f)
    page.locator('#cash-files').set_input_files(
        dict(name='fixture.xlsx', mimeType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer=f.getvalue()))
    page.locator('#cash-start').fill('2026-12-07')
    page.locator('#cash-opening').fill(opening)
    page.locator('#cash-confirm').check()
    page.locator('#cash-run').click()
    expect(page.locator('#cash-status')).not_to_have_text('Chưa tính.')

def frame(sheet, last):
    assert sheet.freeze_panes=='A2', sheet.title
    assert sheet['A1'].fill.patternType=='solid'
    assert sheet[last].border.bottom.style=='thin', (sheet.title,last)

def main(candidate, baseline=None):
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
        page=browser.new_page(accept_downloads=True,viewport={'width':390,'height':860})
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith((candidate, baseline or candidate)) and r.request.method=='GET' else r.abort())
        if baseline:
            page.goto(baseline+'/cash-forecast.html')
            old=click_file(page,'#cash-sample-file')
            assert old.active.max_row==1 and not old.active.freeze_panes
            old.active.append(['0001','2026-12-07','THU',500,'2026-12-14'])
            run(page,old)
            old_result=click_file(page,'#cash-save')
            assert not old_result['DuBao13Tuan'].freeze_panes and not old_result['DuBao13Tuan']['G2'].has_style
            print('Baseline defect: downloaded input is one unframed heading row; Excel forecast has no styled value cells.')
        page.goto(candidate+'/cash-forecast.html')
        assert page.get_by_text('Thử dữ liệu giả',exact=True).count()==0
        b=click_file(page,'#cash-sample-file');s=b.active
        assert b.sheetnames==['DuKien'] and s.max_row==25 and s.max_column==5
        assert [c.value for c in s[1]]==['id','ngay','loai','so_tien','ngay_kich_ban']
        frame(s,'E25')
        assert s['A25'].number_format=='@' and s['B25'].number_format=='@' and s['D25'].number_format=='General'
        assert not any(c.value is not None for row in s.iter_rows(min_row=2) for c in row)
        for i,row in [(2,['0001','2026-12-07','THU',500,'2026-12-14']),(26,['0002','2026-12-13','CHI',1200,None])]:
            for j,value in enumerate(row,1): s.cell(i,j,value)
        run(page,b)
        out=click_file(page,'#cash-save')
        sh=out['DuBao13Tuan'];src=out['Nguon']
        assert sh.max_row==14
        assert [sh[k].value for k in ('E2','F2','G2','K2','K3')]==[500,1200,300,-200,300]
        assert src['B2'].value=='0001' and src['B2'].data_type=='s' and src['A3'].value==26
        assert sh['G2'].data_type=='n' and sh.auto_filter.ref=='A1:L14'
        for k,v in (('DuBao13Tuan','L14'),('Nguon','H3'),('Pham vi','B9')):frame(out[k],v)
        s['D2']=501;run(page,b)
        assert click_file(page,'#cash-save')['DuBao13Tuan']['G2'].value==301
        s['D2']=date(2023,3,15);run(page,b)
        expect(page.locator('#cash-status')).to_contain_text('Ô D2')
        expect(page.locator('#cash-save')).to_be_disabled()
        s['D2']=501;s['A2']=1;s['A2'].number_format='0000';run(page,b)
        expect(page.locator('#cash-status')).to_contain_text('Ô A2')
        expect(page.locator('#cash-save')).to_be_disabled()
        s['A2']='0001';s['D2']=None;run(page,b)
        expect(page.locator('#cash-save')).to_be_disabled()
        b=click_file(page,'#cash-sample-file');run(page,b)
        out=click_file(page,'#cash-save')
        assert out['Nguon']['E2'].value=='Không có giao dịch'
        frame(out['Nguon'],'E2')
        assert out['DuBao13Tuan']['G14'].value==1000
        print('Native browser XLSX: 24 framed blank rows; line 26 included; 13 weeks/3 sheets; 300/-200→300; +1→301; zeros, missing amount, date and empty dataset verified.')
        browser.close()

if __name__=='__main__':
    main(*sys.argv[1:])
