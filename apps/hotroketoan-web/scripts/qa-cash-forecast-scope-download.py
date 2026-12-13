"""Smoke test for the cash forecast demo, file upload, scope gate and real Excel export."""
from io import BytesIO
from pathlib import Path
import sys
import os
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright,expect

base=sys.argv[1].rstrip('/')
flavor=sys.argv[2] if len(sys.argv)>2 else 'candidate'
b=Workbook()
b.active.append(['id','ngay','loai','so_tien','ngay_kich_ban'])
b.active.append(['CF-001','2026-12-09','THU',50000,''])
buf=BytesIO()
b.save(buf)
b.close()
with sync_playwright() as p:
    exe=os.getenv('CHROMIUM_PATH')
    br=p.chromium.launch(executable_path=exe,args=['--no-sandbox','--disable-dev-shm-usage','--single-process','--disable-gpu'])
    page=br.new_page(viewport={'width':390,'height':844},accept_downloads=True)
    page.goto(base+'/cash-forecast.html')
    def loc(s): return page.locator('#cash-'+s)
    def download():
        with page.expect_download() as d: loc('save').click()
        return d.value.suggested_filename,load_workbook(BytesIO(Path(d.value.path()).read_bytes()),data_only=True)
    loc('sample').click()
    assert loc('opening').input_value()=='1000'
    demo_name,demo=download()
    print(flavor,'DEMO',demo_name,demo.sheetnames,loc('status').text_content())
    loc('files').set_input_files({'name':'synthetic.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':buf.getvalue()})
    if flavor=='live':
        assert loc('opening').input_value()=='1000' and loc('start').input_value()=='2026-12-07'
        loc('run').click()
        expect(loc('save')).to_be_enabled()
        out_name,out=download()
        assert demo_name==out_name and 'Pham vi' not in out and 'Pham vi' not in demo
        assert out['DuBao13Tuan']['D2'].value=='1000' and out['DuBao13Tuan']['G2'].value=='51000'
        assert out['Nguon']['B2'].value=='CF-001'
        print(flavor,'UPLOAD',out_name,out.sheetnames,out['DuBao13Tuan']['D2'].value,out['DuBao13Tuan']['G2'].value)
    else:
        assert demo_name.startswith('Gia-lap-') and demo['Pham vi']['B2'].value.startswith('Giả lập')
        assert loc('opening').input_value()=='' and loc('start').input_value()==''
        loc('run').click()
        expect(loc('status')).to_contain_text('Xác nhận ngày bắt đầu')
        expect(loc('save')).to_be_disabled()
        loc('start').fill('2026-12-07');loc('opening').fill('400000')
        loc('run').click();expect(loc('save')).to_be_disabled()
        loc('confirm').check();loc('run').click();expect(loc('save')).to_be_enabled()
        out_name,out=download()
        assert demo_name!=out_name and out['Pham vi']['B5'].value==400000
        assert out['DuBao13Tuan']['D2'].value==400000 and out['DuBao13Tuan']['G2'].value==450000
        assert out['Nguon']['B2'].value=='CF-001'
        print(flavor,'UPLOAD',out_name,out.sheetnames,out['DuBao13Tuan']['D2'].value,out['DuBao13Tuan']['G2'].value)
    br.close()
