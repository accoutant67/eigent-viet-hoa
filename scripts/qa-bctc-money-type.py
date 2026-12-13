"""Synthetic BCTC exclusion of non-VND cell types: browser upload, compare, and reopen."""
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
    mapping = Workbook()
    mapping.active.append(['tai_khoan', 'nhom', 'tinh_chat'])
    mapping.active.append(['0001', 'TAI_SAN', 'THONG_THUONG'])
    mapping.active.append(['411', 'VON_CHU_SO_HUU', 'THONG_THUONG'])
    upload('mapping', mapping)
    cases = [
        ('date-opening', 'B2', 'yyyy-mm-dd', 'ngày/giờ'),
        ('percent-movement', 'E3', '0%', 'phần trăm'),
        ('foreign-currency', 'F2', '[$USD-409]#,##0', 'ngoại tệ'),
        ('foreign-symbol', 'F2', '€ #,##0', 'ngoại tệ'),
        ('grouping', 'F2', '#,##0', None),
        ('literal-percent', 'F2', '#,##0"%"', None),
        ('explicit-vnd', 'F2', '[$VND-42A]#,##0', None),
        ('non-money-column', 'A2', '0%', None),
    ]
    for label, addr, fmt, bad_type in cases:
        source = Workbook()
        source.active.append(['tai_khoan', 'du_no_dau', 'du_co_dau', 'phat_sinh_no',
                              'phat_sinh_co', 'du_no_cuoi', 'du_co_cuoi'])
        source.active.append(['0001', 100000, 0, 50000, 0, 150000, 0])
        source.active.append(['411', 0, 100000, 0, 50000, 0, 150000])
        source.active[addr].number_format = fmt
        upload('source', source)
        expect(b('download')).to_be_disabled()
        b('confirm').check()
        b('run').click()
        if bad_type and not old:
            expect(b('status')).to_contain_text(f'ô Excel {addr} dùng định dạng {bad_type}')
            expect(b('download')).to_be_disabled()
            print(label, addr, 'blocked', flush=True)
            continue
        expect(b('status')).to_contain_text('Đã đối chiếu khớp')
        with page.expect_download() as result:
            b('download').click()
        out = load_workbook(BytesIO(result.value.path().read_bytes()))
        assert out['Soat xet']['C5'].value == 150000 and out['Soat xet']['C7'].value == 150000
        assert out['Soat xet']['C5'].border.bottom.style == 'thin'
        assert out['Truy vet']['A2'].value == '0001' and out['Truy vet']['A2'].data_type == 's'
        out.close()
        print(label, addr, 'OLD false pass' if old and bad_type else 'framed XLSX reopened', flush=True)
    browser.close()
base.shutdown()
