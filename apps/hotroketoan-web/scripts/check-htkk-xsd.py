#!/usr/bin/env python3
"""Offline check for synthetic XML against two schemas from the pinned HTKK package.
No installer or schema is bundled, no network/schema downloads and no filing.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import re
from lxml import etree

SCHEMAS = {
    "01/GTGT": ("_1_gtgt_tt89_309.xsd", "8481f7c98ca9e008742552bda4f7ecc814cb91d453584b179fdf2d7767d9da19"),
    "05/QTT-TNCN": ("_5_qtt_tncn_tt89_309.xsd", "39604709e3ae32218b3deeee458851c06855e784603cc5a0120bd4a4a3e4b8e5"),
}
DEPS = {
    "tkhaithue_dbhc.xsd": ("tkhaithue_dbhc.xsd", "aba7f2acbc9332caaf3eb2da9a081a3d876ddc7813d6230921da48c775460011"),
    "xmldsig-core-schema.xsd": ("xmldsig_core_schema.xsd", "c3b5160be1852606d10f6928e0b214d418f8dd418667cb2fb88fec31e4e6f56d"),
}

def checked(folder, descriptor):
    name, digest = descriptor
    source = folder / name
    if source.is_symlink() or not source.is_file() or source.stat().st_size > 2_000_000:
        raise SystemExit(f"Missing or unsupported input: {name}")
    raw = source.read_bytes()
    if sha256(raw).hexdigest() != digest:
        raise SystemExit(f"Wrong or changed HTKK artifact: {name}")
    return raw

def main():
    ap = ArgumentParser(description=__doc__)
    ap.add_argument("schema_dir", type=Path)
    ap.add_argument("form", choices=SCHEMAS)
    ap.add_argument("synthetic_xml", type=Path)
    ap.add_argument("--expect-rejected", action="store_true")
    args = ap.parse_args()
    contents = {k: checked(args.schema_dir, v) for k, v in DEPS.items()}
    class OfflineResolver(etree.Resolver):
        def resolve(self, url, public_id, context):
            name = re.split(r"[\\/]", url.casefold())[-1]
            if name not in contents:
                raise OSError("Unlisted XSD dependency")
            return self.resolve_string(contents[name], context)
    parser = etree.XMLParser(resolve_entities=False, no_network=True, load_dtd=False)
    parser.resolvers.add(OfflineResolver())
    schema = etree.XMLSchema(etree.fromstring(checked(args.schema_dir, SCHEMAS[args.form]), parser))
    if args.synthetic_xml.stat().st_size > 5_000_000:
        raise SystemExit("Input too large for this QA check.")
    raw = args.synthetic_xml.read_bytes()
    if re.search(rb"<!DOCTYPE|<!ENTITY", raw, re.I):
        raise SystemExit("DTD/entity declarations not accepted.")
    sample = etree.fromstring(raw, parser=etree.XMLParser(resolve_entities=False, no_network=True, load_dtd=False))
    ok = schema.validate(sample)
    print(f"{args.form}: compiled pinned XSD; synthetic input {'accepted' if ok else 'rejected'} by XSD.")
    print("Does not prove HTKK Windows import compatibility or filing acceptance.")
    return 0 if ok != args.expect_rejected else 1

if __name__ == "__main__":
    raise SystemExit(main())
