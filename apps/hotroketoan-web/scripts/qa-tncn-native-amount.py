"""Browser check: CHROMIUM_PATH=/path/chromium python scripts/qa-tncn-native-amount.py <base URL>."""
import os
import sys
from pathlib import Path
from io import BytesIO
from datetime import date,timedelta
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

# Title, permuted schema, one row of ordinary positive controls and one target.
header=['thang','cccd','thuc_lanh','ho_ten','thu_nhap_chiu_thue_da_xac_minh','thue_da_khau_tru','ma_bang_luong']
jan=['2025-01','000000000001',9_800_000,'Nhân vật giả A',10_000_000,200_000,'L01']
feb=['2025-02','000000000001',10_955_000,'Nhân vật giả A',11_000_000,45_000,'L02']
cases={'general':None,'native_taxable':(4,date(2023,3,15),'E4'),
       'native_withheld':(5,date(2023,3,15),'F4'),
       'native_net_duration':(2,timedelta(days=1),'C4')}
payloads={}
for name,injected in cases.items():
    wb=Workbook()
    s=wb.active
    s.append(['Bảng lương kiểm thử'])
    s.append(header)
    s.append(jan)
    row=feb[:]
    if injected: row[injected[0]]=injected[1]
    else: row[4]='11000000'  # Positive text amount plus positive native numeric amount.
    s.append(row)
    content=BytesIO()
    wb.save(content)
    payloads[name] = content.getvalue()

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--disable-gpu'])
    page=b.new_page(accept_downloads=True)
    page.goto(sys.argv[1].rstrip('/')+'/tncn.html')
    for name,injected in cases.items():
        page.locator('#tncn-file').set_input_files({'name':name+'.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':payloads[name]})
        page.locator('#tncn-year').fill('2025')
        page.locator('#tncn-run').click()
        expect(page.locator('#tncn-download')).to_be_enabled()
        out={}
        for k in ('download','trace'):
            with page.expect_download() as d: page.locator('#tncn-'+k).click()
            out[k]=list(load_workbook(BytesIO(Path(d.value.path()).read_bytes()),data_only=True)['KetQua'].values)
        summary=out['download'][1]
        last=out['trace'][-1]
        assert last[1]==4
        if not injected:
            assert '0 cần rà' in page.locator('#tncn-status').text_content()
            assert summary[3:9]==(21_000_000,245_000,20_755_000,2,2,0)
            assert last[9]=='DA_CONG'
        else:
            assert '1 cần rà' in page.locator('#tncn-status').text_content()
            assert summary[3:9]==(10_000_000,200_000,9_800_000,1,1,1)
            assert last[9]=='CAN_RA' and last[10]=='SO'
            assert ('ô Excel '+injected[2]) in last[11]
        print(name,summary[3:9],last[9:12])
    b.close()
