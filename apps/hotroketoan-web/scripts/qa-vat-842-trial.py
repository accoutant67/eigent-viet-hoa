"""Browser downloads of synthetic XML only, with pinned offline validation."""
import hashlib
import os
from pathlib import Path
import sys
from lxml import etree as E
from playwright.sync_api import sync_playwright, expect

root = Path(sys.argv[2])
hashes = {
    '_1_gtgt_tt80_283.xsd': '8d4c0d88100e858ddfe221d080a6a338776d1364c7de04347bfb990d04833003',
    'tkhaithue.xsd': '8f451719355b5a6247f65a34a37584b4a0c7f7cc81a568e1033d08b8fe9b8c1d',
    'xmldsig_core_schema.xsd': 'c3b5160be1852606d10f6928e0b214d418f8dd418667cb2fb88fec31e4e6f56d',
}


def pinned(name):
    data = (root / name).read_bytes()
    assert hashlib.sha256(data).hexdigest() == hashes[name]
    return data


class Resolver(E.Resolver):
    def resolve(self, url, _, context):
        name = Path(url.replace(chr(92), '/')).name.casefold().replace('-', '_')
        if name not in ('tkhaithue.xsd', 'xmldsig_core_schema.xsd'):
            raise IOError('Unexpected XSD dependency: ' + name)
        return self.resolve_string(pinned(name), context)


parser = E.XMLParser(no_network=True, resolve_entities=False, load_dtd=False)
parser.resolvers.add(Resolver())
schema = E.XMLSchema(E.fromstring(pinned('_1_gtgt_tt80_283.xsd'), parser))
common = {'maDVu': 'SKILL-DEMO', 'maTKhai': '842', 'pbanTKhaiXML': '2.8.3', 'loaiTKhai': 'C', 'soLan': '0'}


def compare(source, wanted):
    z = E.fromstring(source, E.XMLParser(no_network=True, resolve_entities=False))
    schema.assertValid(z)
    for k, v in {**common, **wanted}.items():
        assert z.findtext('.//{*}' + k) == v, (k, z.findtext('.//{*}' + k), v)
    assert z.find('.//{*}PLuc') is None and z.find('.//{*}Signature') is None


with sync_playwright() as pw:
    origin = sys.argv[1].rstrip('/')
    browser = pw.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],
                                 args=['--no-sandbox', '--single-process', '--disable-gpu'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, accept_downloads=True)
    errors, outside = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('request', lambda r: outside.append(r.url) if not r.url.startswith(origin + '/') else None)
    page.goto(origin + '/vat-842-trial.html')
    g = lambda name: page.locator('#trial-' + name)
    assert page.evaluate('document.documentElement.scrollWidth') == 390
    cases = [('2025-03', 'M', '03/2025', '01/03/2025', '6000000', '5000000'),
             ('2025-Q1', 'Q', '1/2025', '01/01/2025', '5500000', '5500000'),
             ('2026-Q3', 'Q', '3/2026', '01/07/2026', '6000000', '5000000'),
             ('2026-09', 'M', '09/2026', '01/09/2026', '6000000', '5000000')]
    cases = [(*x, '1000000', '0') for x in cases] + [
        ('2025-Q1','Q','1/2025','01/01/2025','6000000','0','6000000','0'),
        ('2025-Q1','Q','1/2025','01/01/2025','6000000','0','10000000','4000000'),
        ('2025-03','M','03/2025','01/03/2025','6000000','1','5999999','0'),
        ('2025-03','M','03/2025','01/03/2025','6000000','0','6000000','0'),
        ('2025-03','M','03/2025','01/03/2025','6000000','0','6000001','1'),
        ('2025-03','M','03/2025','01/03/2025','6000000','0','10000000','4000000')]
    for period, typ, rendered, start, deductible, total, opening, carry in cases:
        g('demo').click()
        g('period').select_option(period)
        g('22').fill(opening)
        g('25').fill(deductible)
        g('confirm').check()
        if period in ('2025-Q1','2025-03'):
            g('carry-use').check()
            expect(g('carry-period')).to_have_value('')
            right,wrong=('2024-Q4','2025-02') if period=='2025-Q1' else ('2025-02','2024-Q4')
            g('carry-period').select_option(wrong)
            g('carry-43').fill(opening)
            g('confirm').check()
            g('run').click()
            expect(g('status')).to_contain_text('cùng số tiền không thay được đúng kỳ')
            expect(g('export')).to_be_disabled()
            g('carry-period').select_option(right)
            expect(g('carry-43')).to_have_value('')
            expect(g('confirm')).not_to_be_checked()
            g('carry-43').fill(opening)
            g('confirm').check()
        g('run').click()
        expect(g('out')).to_contain_text('Tự tính')
        g('export').click()
        expect(g('save-excel')).to_be_visible()
        if period=='2025-Q1':
            expect(g('save-excel')).to_be_enabled()
        else:
            expect(g('save-excel')).to_be_disabled()
            expect(g('file-status')).to_contain_text('chưa có đúng khung')
        g('cancel').click()
        g('export').click()
        with page.expect_download() as d:
            g('save').click()
        assert period in d.value.suggested_filename
        compare(Path(d.value.path()).read_bytes(), {'kyKKhai': rendered, 'kieuKy': typ, 'kyKKhaiTuNgay': start,
                                                      'ct29': '20000000', 'ct30': '40000000', 'ct31': '2000000',
                                                      'ct32': '100000000', 'ct33': '10000000', 'ct27': '160000000',
                                                      'ct35': '12000000', 'ct25': deductible, 'ct22': opening,
                                                      'ct40a': total, 'ct40': total, 'ct41': carry, 'ct42': '0', 'ct43': carry})
    g('29').fill('')
    expect(g('confirm')).not_to_be_checked()
    expect(g('export')).to_be_disabled()
    g('confirm').check()
    g('run').click()
    expect(g('status')).to_contain_text('Điền đủ')
    expect(g('export')).to_be_disabled()
    assert not errors and not outside, (errors, outside)
    print('Ten browser XML downloads passed pinned XSD, period and arithmetic checks; missing source and unsupported Excel blocked.')
