#!/usr/bin/env python3
"""Check 4 synthetic 01/GTGT documents in memory against private HTKK 5.8.6 XSDs.

Use --tt80-dir and --tt89-dir to point to extracted installer members; directories
may be the same. TT80 dir must contain menu.xml. No installation or requests made.
This does not prove native HTKK period encoding, tax calculations, or filing.
The installer offers TT89 from 01/10/2026 and retains TT80 through 31/12/2026.
Those are software menu ranges, not legal rules. Jul–Sep/Q3 and supplements
are excluded from the matrix pending verification of native selection.
"""
from argparse import ArgumentParser
from copy import deepcopy
from datetime import date, datetime
from hashlib import sha256
from pathlib import Path

from lxml import etree as E

NS = 'http://kekhaithue.gdt.gov.vn/TKhaiThue'
XS = 'http://www.w3.org/2001/XMLSchema'
XSI = 'http://www.w3.org/2001/XMLSchema-instance'
HASH = {
    'menu.xml': '6e2cd93cc0f388fd79b51018453c1d865d4727de2c7bece48be2ffb02466bc66',
    '_1_gtgt_tt80_283.xsd': '8d4c0d88100e858ddfe221d080a6a338776d1364c7de04347bfb990d04833003',
    '_1_gtgt_tt80_xml_283.xml': '7ba334067c52ea22cd744dcf2c0ff444190d6661f6b3e9b3ea08e5ead574830c',
    'tkhaithue.xsd': '8f451719355b5a6247f65a34a37584b4a0c7f7cc81a568e1033d08b8fe9b8c1d',
    'xmldsig_core_schema.xsd': 'c3b5160be1852606d10f6928e0b214d418f8dd418667cb2fb88fec31e4e6f56d',
    '_1_gtgt_tt89_309.xsd': '8481f7c98ca9e008742552bda4f7ecc814cb91d453584b179fdf2d7767d9da19',
    '_1_gtgt_tt89_xml_309.xml': '6617d38e8391ad72eda2874b62e518e812afc6fd7a2f3b8779d2e41b1ab1e4dd',
    'tkhaithue_dbhc.xsd': 'aba7f2acbc9332caaf3eb2da9a081a3d876ddc7813d6230921da48c775460011',
}
VERSIONS = {
    'TT80': ('283', 'tkhaithue.xsd', '842', '2.8.3', 'D1'),
    'TT89': ('309', 'tkhaithue_dbhc.xsd', '2032', '3.0.9', 'Z5'),
}
# Month and quarter strings below are illustrative, following the annotations in
# the common XSD. None is claimed to be read from an actual HTKK export.
CASES = [
    ('TT80', 'M', '06/2026', '2026-06-01', '2026-06-30'),
    ('TT80', 'Q', '2/2026', '2026-04-01', '2026-06-30'),
    ('TT89', 'M', '10/2026', '2026-10-01', '2026-10-31'),
    ('TT89', 'Q', '4/2026', '2026-10-01', '2026-12-31'),
]


def parser():
    return E.XMLParser(resolve_entities=False, load_dtd=False, no_network=True)


def pinned(directory, name):
    source = (directory / name).read_bytes()
    if sha256(source).hexdigest() != HASH[name]:
        raise ValueError('HTKK source hash differs: ' + name)
    return source


def q(tag):
    return '{' + NS + '}' + tag


def info(menu, ver, start, end):
    suffix, base, code, version, menu_id = VERSIONS[ver]
    entry = menu.find('.//Menu[@ID="' + menu_id + '"]')
    if entry is None or (entry.get('MaToKhai'), entry.get('VersionXML'), entry.get('MaFile')) != (
            code, version, '01_GTGT_' + ver):
        raise ValueError('HTKK menu form code/version miss: ' + ver)
    validity = entry.find('Validity')
    fmt = '%d/%m/%Y'
    first = datetime.strptime(validity.get('StartDate'), fmt).date()
    last = datetime.strptime(validity.get('EndDate'), fmt).date() if validity.get('EndDate') else date.max
    if not first <= start <= end <= last:
        raise ValueError('Vetted fixture outside installer menu window: ' + ver)
    return suffix, base, code, version


def check(directory, menu, ver, kind, period, start_iso, end_iso):
    start, end = date.fromisoformat(start_iso), date.fromisoformat(end_iso)
    suffix, base, code, version = info(menu, ver, start, end)
    dependencies = {name: pinned(directory, name) for name in {base, 'xmldsig_core_schema.xsd'}}

    class Resolver(E.Resolver):
        def resolve(self, url, public_id, context):
            name = Path(url.replace(chr(92), '/')).name.casefold()
            if name == 'xmldsig-core-schema.xsd':
                name = 'xmldsig_core_schema.xsd'
            if name not in dependencies:
                raise OSError('Unlisted schema dependency: ' + name)
            return self.resolve_string(dependencies[name], context)

    safe = parser()
    safe.resolvers.add(Resolver())
    schema_doc = E.fromstring(pinned(directory, f'_1_gtgt_{ver.lower()}_{suffix}.xsd'), safe)
    schema = E.XMLSchema(schema_doc)
    required = schema_doc.xpath('./xs:redefine/xs:complexType[@name="CTieuTKhaiChinhType"]//xs:element',
                                namespaces={'xs': XS})
    scalar = {n.get('name') for n in required if n.get('type') in {
        'xs:long', 'xs:nonNegativeInteger', 'xs:boolean', 'xs:integer'}}
    template_name = f'_1_gtgt_{ver.lower()}_xml_{suffix}.xml'
    synthetic = E.fromstring(pinned(directory, template_name), parser())
    for tag in ('PLuc', 'DLyThue'):
        node = synthetic.find('.//' + tag)
        node.getparent().remove(node)

    fields = dict(mst='0000000000', tenNNT='SYNTHETIC ONLY', tieuMucHachToan='0000',
                  loaiTKhai='C', soLan='0', ct21='true', ngayKy='2027-01-01', ngayLapTKhai='2027-01-01',
                  maTKhai=code, pbanTKhaiXML=version, kieuKy=kind, kyKKhai=period,
                  kyKKhaiTuNgay=start.strftime('%d/%m/%Y'), kyKKhaiDenNgay=end.strftime('%d/%m/%Y'),
                  kyKKhaiTuThang=start.strftime('%m/%Y'), kyKKhaiDenThang=end.strftime('%m/%Y'))
    for node in synthetic.iter():
        tag = node.tag
        if tag in fields:
            node.text = fields[tag]
        elif tag in scalar:
            if tag.endswith('_Cqt'):
                node.set('{' + XSI + '}nil', 'true')
            else:
                node.text = '0'
        node.tag = q(tag)
    schema.assertValid(synthetic)

    # Confirm the schema stops an invalid kind, but not a calendar error in this string field.
    bad_kind = deepcopy(synthetic)
    bad_kind.find('.//' + q('kieuKy')).text = 'INVALID-PERIOD'
    if schema.validate(bad_kind):
        raise AssertionError('Unexpected acceptance of an invalid period kind')
    bad_end = deepcopy(synthetic)
    bad_end.find('.//' + q('kyKKhaiDenNgay')).text = '99/99/2026'
    if not schema.validate(bad_end):
        raise AssertionError('Expected a non-calendar-validated string field')
    print(f'PASS {ver} {kind} {period}, {code}/{version}: XSD accepts synthetic only; rejects bad kind; '
          'does not detect impossible end date')


def main():
    argp = ArgumentParser(description=__doc__)
    argp.add_argument('--tt80-dir', type=Path, required=True)
    argp.add_argument('--tt89-dir', type=Path, required=True)
    args = argp.parse_args()
    menu = E.fromstring(pinned(args.tt80_dir, 'menu.xml'), parser())
    dirs = {'TT80': args.tt80_dir, 'TT89': args.tt89_dir}
    for case in CASES:
        check(dirs[case[0]], menu, *case)
    print('4 synthetic cases only. No genuine HTKK export, no Windows import, no filing validation.')


if __name__ == '__main__':
    main()
