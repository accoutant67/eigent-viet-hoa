"""Replay actual XLSX import/export, baseline or candidate, from a local copy."""
import io
import sys
import os
from pathlib import Path
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

p0="NV-H\u00d2A-001";p1="NV-HO\u0300A-001"
mode=sys.argv[2]
def upload(rows):
    w=Workbook();w.active.title="BangLuong"
    w.active.append(['ma_nv','ky_luong','luong_co_ban','phu_cap','bao_hiem','thue_khau_tru','khau_tru_khac','thuc_nhan_khai_bao'])
    for name in rows:
        w.active.append((name,"2026-11",4000000,0,0,0,0,4000000) if name=="NV-002" else (name,"2026-11",10000000,0,1000000,0,0,9000000))
    b=io.BytesIO();w.save(b)
    return {'name':'synthetic.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':b.getvalue()}

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--single-process','--disable-gpu'])
    page=browser.new_page(viewport={'width':390,'height':820},accept_downloads=True)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(sys.argv[1]+'/payroll.html')
    find=lambda id: page.locator('#payroll-'+id)
    find('period').fill('2026-11')
    def run(rows, status):
        find('file').set_input_files(upload(rows))
        expect(find('save')).to_be_disabled()
        find('confirm').check();find('run').click()
        expect(find('status')).to_contain_text(status)
        with page.expect_download() as x: find('save').click()
        book=load_workbook(io.BytesIO(Path(x.value.path()).read_bytes()),data_only=True)
        return list(book['DoiChieu'].values)
    candidate = mode=='candidate'
    r=run([p0,p1,"NV-002"],'1 khớp · 0 lệch · 2 không tính' if candidate else '3 khớp · 0 lệch · 0 không tính')
    assert r[-1][12]==(4_000_000 if candidate else 22_000_000)
    assert set(x[1] for x in r[1:-1])=={p0,p1,"NV-002"}
    if candidate:
        invalid=[x for x in r[1:-1] if x[3]=='Không tính']
        assert {(x[0],x[1]) for x in invalid}=={(2,p0),(3,p1)} and all(x[12] is None for x in invalid)
        good=run([p0,"NV-002"],'2 khớp · 0 lệch · 0 không tính')
        assert good[-1][12]==13_000_000
    assert not errors
    print(mode,r[-1][12])
    browser.close()
