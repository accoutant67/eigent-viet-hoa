"""Synthetic Chromium + native XLSX acceptance. Supply candidate and optionally prior URL."""
import argparse
import datetime
import io
import os
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright

def upload(kind):
    b=Workbook()
    s=b.active
    s.append(['id','ngay','loai','so_tien','ngay_kich_ban'])
    s.append(['0001','2026-12-07','THU',500,'2026-12-14'])
    s.append(['0002','2026-12-13','CHI',1200,None])
    if kind=='date':s['D2']=datetime.date(2023,3,15)
    if kind=='duration':s['D2']=0.5;s['D2'].number_format='[h]:mm'
    if kind=='numeric-id':s['A2']=1;s['A2'].number_format='0000'
    f=io.BytesIO();b.save(f)
    return {'name':kind+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':f.getvalue()}

def submit(page,kind):
    page.locator('#cash-files').set_input_files(upload(kind))
    page.locator('#cash-start').fill('2026-12-07')
    page.locator('#cash-opening').fill('1000')
    confirm=page.locator('#cash-confirm')
    if confirm.count():confirm.check()
    page.locator('#cash-run').click()
    page.wait_for_function("!document.querySelector('#cash-status').textContent.includes('Chưa tính.')")

def workbook(page):
    with page.expect_download() as d:page.locator('#cash-save').click()
    with open(d.value.path(),"rb") as f: return load_workbook(io.BytesIO(f.read()),data_only=True)

def main():
    p=argparse.ArgumentParser();p.add_argument('candidate');p.add_argument('--prior');a=p.parse_args()
    with sync_playwright() as s:
        browser=s.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--single-process','--disable-gpu'])
        page=browser.new_page(accept_downloads=True)
        if a.prior:
            page.goto(a.prior)
            submit(page,'date');b=workbook(page)
            assert int(b['DuBao13Tuan']['E2'].value)==45000 and int(b['DuBao13Tuan']['G2'].value)==44800
            submit(page,'numeric-id');b=workbook(page)
            assert b['Nguon']['B2'].value=='1'
            print('Prior replay: D2 date 45000 collected; source id 0001 became 1.')
        page.goto(a.candidate)
        submit(page,'regular');b=workbook(page)
        sh=b['DuBao13Tuan']
        assert [sh[k].value for k in ('E2','G2','K2','K3')]==[500,300,-200,300]
        assert sh['G2'].data_type=='n' and b['Nguon']['B2'].value=='0001' and b['Nguon']['B2'].data_type=='s'
        for kind,cell in [('date','D2'),('duration','D2'),('numeric-id','A2')]:
            submit(page,kind)
            assert 'Ô '+cell in page.locator('#cash-status').inner_text()
            assert page.locator('#cash-save').is_disabled()
            assert page.locator('#cash-out table').count()==0
            submit(page,'regular')
            assert workbook(page)['DuBao13Tuan']['G2'].value==300
            print('Candidate: '+kind+' blocked at '+cell+'; valid workbook recovered.')
        browser.close()

if __name__=='__main__':main()
