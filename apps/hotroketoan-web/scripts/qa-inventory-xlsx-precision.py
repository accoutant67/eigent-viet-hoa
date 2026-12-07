"""Chromium proof: exact native XLSX precision at the 15-digit limit."""
import os
import re
import sys
from tempfile import TemporaryDirectory
from io import BytesIO
from pathlib import Path
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect
from decimal import Decimal
opening_cols=['ma_hang','don_vi','ton_dau','ton_cuoi_doi_chieu']
move_cols=['ngay','so_ct','dong','ma_hang','don_vi','loai','so_luong']
fixtures={'opening.xlsx':[opening_cols,['0042','ml',999999999999.998,999999999999.999],['D12','kg',0,'']],
          'safe.xlsx':[move_cols,['2026-11-02','0150',1,'0042','ml','NHAP',.001]],
          'unsafe.xlsx':[move_cols,['2026-11-02','0150',1,'0042','ml','NHAP',.003]]}
def run(root, url):
    for name, rows in fixtures.items():
        b=Workbook()
        for r in rows:b.active.append(r)
        if name=='opening.xlsx':
            for a in ['C2','D2']:b.active[a].number_format='#,##0.000'
        b.save(root / name)
    with sync_playwright() as p:
        executable=os.environ.get("CHROMIUM_PATH")
        b=p.chromium.launch(executable_path=executable,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--disable-gpu'])
        page=b.new_page(viewport={'width':390,'height':844},accept_downloads=True)
        page.goto(url.rstrip('/') + '/inventory.html')
        page.locator('#inv-period').fill('2026-11')
        page.locator('#inv-opening').set_input_files(str(root / 'opening.xlsx'))
        for f in ['safe.xlsx','unsafe.xlsx','safe.xlsx']:
            page.locator('#inv-moves').set_input_files(str(root / f))
            page.locator('#inv-run').click()
            if f=='unsafe.xlsx':
                expect(page.locator('#inv-status')).to_have_text(re.compile(r'Không thể xuất Excel mà giữ chính xác.*NhapXuatTon!F2'))
                expect(page.locator('#inv-save')).to_be_disabled()
                print(f,page.locator('#inv-status').text_content(),'download disabled')
                continue
            expect(page.locator('#inv-save')).to_be_enabled()
            with page.expect_download() as d: page.locator('#inv-save').click()
            out=load_workbook(BytesIO(Path(d.value.path()).read_bytes()),data_only=True)
            s=out['NhapXuatTon']; t=out['DongDaTinh']
            assert s['A2'].data_type=='s' and s['A2'].value=='0042'
            assert s['F2'].data_type=='n' and Decimal(str(s['F2'].value))==Decimal('999999999999.999')
            assert s['G2'].data_type=='n' and Decimal(str(s['G2'].value))==Decimal('999999999999.999')
            assert s['H2'].data_type=='n' and s['H2'].value==0 and s['I2'].value=='Khớp'
            assert s['G3'].value is None and s['H3'].value is None
            assert t['C2'].data_type=='s' and t['C2'].value=='0150'
            assert t['H2'].data_type=='n' and t['H2'].value==.001
            print(f,page.locator('#inv-status').text_content(),'F2',s['F2'].data_type,s['F2'].value,'H2',s['H2'].value,'G3/H3',s['G3'].value,s['H3'].value)
        b.close()

if __name__ == "__main__":
    with TemporaryDirectory() as work:
        run(Path(work), sys.argv[1])
