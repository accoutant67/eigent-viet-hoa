#!/usr/bin/env python3
"""Verify synthetic, in-memory controls only; no Windows import or tax filing."""
from argparse import ArgumentParser
from copy import deepcopy
from pathlib import Path
from runpy import run_path

from lxml import etree as E

NS = 'http://kekhaithue.gdt.gov.vn/TKhaiThue'
XSI = 'http://www.w3.org/2001/XMLSchema-instance'
TEMPLATE = ('_1_gtgt_tt89_xml_309.xml', '6617d38e8391ad72eda2874b62e518e812afc6fd7a2f3b8779d2e41b1ab1e4dd')


def main():
    ap = ArgumentParser(description=__doc__)
    ap.add_argument('reference_dir', type=Path)
    directory = ap.parse_args().reference_dir
    pin = run_path(str(Path(__file__).with_name('check-htkk-xsd.py')))
    check = pin['checked']
    key = 'tkhaithue_dbhc.xsd'
    deps = {key: check(directory, pin['DEPS'][key])}

    class Resolver(E.Resolver):
        def resolve(self, url, public_id, context):
            name = url.replace(chr(92), '/').rsplit('/', 1)[-1].casefold()
            if name not in deps:
                raise OSError('Unlisted XSD dependency')
            return self.resolve_string(deps[name], context)

    def parser():
        return E.XMLParser(resolve_entities=False, load_dtd=False, no_network=True)

    p = parser()
    p.resolvers.add(Resolver())
    schema_doc = E.fromstring(check(directory, pin['SCHEMAS']['01/GTGT']), p)
    schema = E.XMLSchema(schema_doc)
    decl = schema_doc.xpath('./xs:redefine/xs:complexType[@name="CTieuTKhaiChinhType"]//xs:element',
                            namespaces={'xs': 'http://www.w3.org/2001/XMLSchema'})
    scalar = {node.get('name') for node in decl if node.get('type') in
              {'xs:nonNegativeInteger', 'xs:long', 'xs:boolean'}}
    zero = E.fromstring(check(directory, TEMPLATE), parser())
    for tag in ('PLuc', 'DLyThue'):
        elt = zero.find('.//' + tag)
        elt.getparent().remove(elt)
    fields = dict(mst='0000000000', tenNNT='SYNTHETIC ONLY', tieuMucHachToan='0000',
                  loaiTKhai='C', kieuKy='M', kyKKhai='11/2026', kyKKhaiTuNgay='01/11/2026',
                  kyKKhaiDenNgay='30/11/2026', kyKKhaiTuThang='11/2026', kyKKhaiDenThang='11/2026',
                  soLan='0', maTKhai='2032', pbanTKhaiXML='3.0.9', ngayLapTKhai='2026-12-04', ngayKy='2026-12-04', ct21='true')

    def q(tag):
        return '{' + NS + '}' + tag

    for elt in zero.iter():
        tag = elt.tag
        if tag in fields:
            elt.text = fields[tag]
        elif tag in scalar:
            if tag.endswith('_Cqt'):
                elt.set('{' + XSI + '}nil', 'true')
            else:
                elt.text = '0'
        elt.tag = q(tag)

    def element(doc, tag):
        found = doc.findall('.//' + q(tag))
        if len(found) != 1:
            raise ValueError('Expected exactly one synthetic field: ' + tag)
        return found[0]

    ordinary = deepcopy(zero)
    values = dict(ct21='false', ct23='100000', ct24='10000', ct25='10000', ct27='200000',
                  ct28='20000', ct32='200000', ct33='20000', ct34='200000', ct35='20000',
                  ct36='10000', ct40a='10000', ct40='10000')
    for tag, value in values.items():
        element(ordinary, tag).text = value
    cases = [('no activity', zero, True), ('purchase/sale', ordinary, True)]
    for name, value, accept in [('wrong arithmetic / XSD cannot detect', '99999', True),
                                ('negative amount', '-1', False), ('empty numeric', None, False)]:
        doc = deepcopy(ordinary)
        element(doc, 'ct40').text = value
        cases.append((name, doc, accept))
    doc = deepcopy(ordinary)
    req = element(doc, 'ct40')
    req.getparent().remove(req)
    cases.append(('missing required field', doc, False))
    doc = deepcopy(ordinary)
    doc.tag = 'HSoThueDTu'
    cases.append(('wrong root namespace', doc, False))
    failed = False
    for name, doc, expected in cases:
        ok = schema.validate(doc)
        failed |= ok != expected
        print(f"{'PASS' if ok == expected else 'FAIL'}: {name} (XSD {'accepted' if ok else 'rejected'})")
    print('Offline synthetic XSD only; not tax formulas, website export, HTKK import or filing.')
    return int(failed)


if __name__ == '__main__':
    raise SystemExit(main())
