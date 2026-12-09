"""Synthetic BCTC account identity guard: browser upload, compare, and reopen."""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread
from openpyxl import Workbook, load_workbook
from playwright.sync_api import expect, sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


base = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=Path(sys.argv[2]).resolve()))
Thread(target=base.serve_forever, daemon=True).start()
old = '--baseline' in sys.argv
with sync_playwright() as session:
    browser = session.chromium.launch(executable_path=str(Path(sys.argv[1]).resolve()),
                                      args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(accept_downloads=True, viewport={'width': 390, 'height': 850})
    page.goto(f'http://127.0.0.1:{base.server_port}/bctc.html')
    b = lambda key: page.locator('#bctc-' + key)

    def upload(key, book):
        stream = BytesIO()
        book.save(stream)
        b(key).set_input_files({'name': key + '.xlsx', 'buffer': stream.getvalue(),
                                'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})

    b('business').fill('Đơn vị đối chứng')
    b('period').fill('2025')
    cases = [('source-pad','Bảng cân đối','0000'), ('mapping-pad','Bảng phân loại','0000'),
             ('mapping-prefix','Bảng phân loại','"TK-"0'), ('source-date','Bảng cân đối','yyyy-mm-dd'),
             ('visible-numeric',None,'0'),('visible-text',None,'0000'),('distinct',None,'General')]
    for label, kind, fmt in cases:
        source = Workbook()
        source.active.append(['tai_khoan', 'du_no_dau', 'du_co_dau', 'phat_sinh_no',
                              'phat_sinh_co', 'du_no_cuoi', 'du_co_cuoi'])
        value='0007' if label=='visible-text' else 7
        source.active.append([value, 100000, 0, 50000, 0, 150000, 0])
        source.active.append(['411', 0, 100000, 0, 50000, 0, 150000])
        mapping = Workbook()
        mapping.active.append(['tai_khoan', 'nhom', 'tinh_chat'])
        mapping.active.append([value, 'TAI_SAN', 'THONG_THUONG'])
        mapping.active.append(['411', 'VON_CHU_SO_HUU', 'THONG_THUONG'])
        if label=='distinct':
            source.active.append(['0007', 0, 0, 0, 0, 0, 0])
            mapping.active.append(['0007','TAI_SAN','THONG_THUONG'])
        if not kind or kind=='Bảng cân đối':
            source.active['A2'].number_format = fmt
        else:
            mapping.active['A2'].number_format = fmt
        upload('mapping',mapping)
        upload('source',source)
        expect(b('download')).to_be_disabled()
        b('confirm').check()
        b('run').click()
        if kind and not old:
            expect(b('status')).to_contain_text(f'{kind} · ô Excel A2 có định dạng làm số hiệu tài khoản hiển thị khác')
            expect(b('download')).to_be_disabled()
            print(label, 'blocked', flush=True)
            continue
        expect(b('status')).to_contain_text('Đã đối chiếu khớp')
        with page.expect_download() as result:
            b('download').click()
        out = load_workbook(BytesIO(result.value.path().read_bytes()))
        assert out['Soat xet']['C5'].value == 150000 and out['Soat xet']['C7'].value == 150000
        assert out['Soat xet']['C5'].border.bottom.style == 'thin'
        assert out['Truy vet']['A2'].value == str(value) and out['Truy vet']['A2'].data_type == 's'
        if label=='distinct': assert {row[0] for row in list(out['Truy vet'].values)[1:]}=={'0007','7','411'}
        out.close()
        print(label, 'OLD false pass' if old and kind else 'framed XLSX reopened', flush=True)
    browser.close()
base.shutdown()
