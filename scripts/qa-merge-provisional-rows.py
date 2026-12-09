"""Native Chromium + independent source and result XLSX reopen for withheld rows."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from sys import argv
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright, expect

dist,chrome=(Path(x).resolve() for x in argv[1:3])
baseline='--baseline' in argv[3:]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*_): pass

HEAD=['ma','so_tien']
def source(name, rows):
    b=Workbook();s=b.active;s.title='Chi tiet'
    for r in rows:s.append(r)
    out=BytesIO();b.save(out)
    raw=out.getvalue()
    assert list(load_workbook(BytesIO(raw)).active.values)==[tuple(r) for r in rows]
    return {'name':name,'mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':raw}

srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=dist))
Thread(target=srv.serve_forever,daemon=True).start()
try:
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=str(chrome),args=['--no-sandbox','--disable-gpu','--single-process'])
        p=b.new_page(viewport={'width':390,'height':850},accept_downloads=True)
        p.goto(f'http://127.0.0.1:{srv.server_port}/merge.html')
        el=lambda suffix:p.locator('#mg-'+suffix)
        def run(rows, sibling=None, amount='so_tien'):
            files=[source('mai.xlsx',rows)]
            if sibling is not None:files.append(source('khac.xlsx',sibling))
            el('files').set_input_files(files)
            el('amount').fill(amount);el('unique').fill('ma')
            el('run').click()
            expect(el('save')).to_be_enabled()
            with p.expect_download() as d:el('save').click()
            name=d.value.suggested_filename
            return name,load_workbook(BytesIO(d.value.path().read_bytes()))
        dirty=[HEAD,['0007',20000],['0007',70000],['0009',40000]]
        name,doc=run(dirty)
        cells=lambda book:{r[0]:r[1:] for r in list(book['DoiChieu'].values) if r[0] is not None}
        data,errors=doc['DuLieu'],doc['NgoaiLe']
        assert cells(doc)['Tổng'][:2]==('1','40000') and cells(doc)['Tệp chưa đọc'][0]=='0'
        assert [r[2] for r in list(errors.values)[1:]]==['2','3']
        assert data['D2'].value=='0009' and data['D2'].data_type=='s'
        assert data['D2'].border.bottom.style=='thin' and data.freeze_panes=='A2' and data.auto_filter.ref=='A1:E2'
        if baseline:
            assert 'CHUA_DU' not in name and 'Trạng thái đối chiếu' not in cells(doc)
            expect(el('results')).to_contain_text('Tổng các dòng đã gộp: 40.000')
            print('RED: 2 withheld duplicate rows, but downloaded default-named file and copied summary have no provisional status.')
        else:
            assert 'CHUA_DU_DONG' in name
            assert 'Tạm tính' in cells(doc)['Trạng thái đối chiếu'][0]
            expect(el('results')).to_contain_text('Tổng tạm tính, còn dòng hoặc sheet cần rà: 40.000')
            name,doc=run(dirty,amount='')
            assert 'CHUA_DU_DONG' in name and 'Tạm tính' in cells(doc)['Trạng thái đối chiếu'][0]
            expect(el('results')).to_contain_text('Chưa đủ dữ liệu')
            name,doc=run([HEAD,['0009',40000]],[['ma','mot_cot_khac']])
            assert 'CHUA_DU_DONG' in name and cells(doc)['Sheet cần rà cấu trúc'][0]=='1'
            name,doc=run([HEAD,['0007',20000],['0008',70000],['0009',40000]])
            assert 'CHUA_DU' not in name and cells(doc)['Tổng'][:2]==('3','130000')
            assert 'Tạm tính' not in cells(doc)['Trạng thái đối chiếu'][0]
            expect(el('results')).to_contain_text('Tổng các dòng đã gộp: 130.000')
            print('GREEN: withheld rows or schema carry provisional marker in UI, filename and XLSX; clean corrected totals remain 130,000.')
        b.close()
finally:
    srv.shutdown()
