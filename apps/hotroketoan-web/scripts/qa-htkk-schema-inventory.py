#!/usr/bin/env python3
"""Compile all pinned HTKK 5.8.6 XSD artifacts offline, not Windows import QA."""
import argparse
import collections
import hashlib
import json
import re
from pathlib import Path

from lxml import etree


PIN = "6d917ec1d1d75293ee7e9d2c29f64a4966ff99cf24312fa7f3d2a424738e5305"
COUNT = 620
XSD = "{http://www.w3.org/2001/XMLSchema}"
LINK = frozenset(XSD + tag for tag in ("include", "redefine", "import", "override"))
COMMON = {
    "tkhaithue.xsd": "tkhaithue.xsd",
    "tkhaithue_dbhc.xsd": "tkhaithue_dbhc.xsd",
    "tkhaidkythue.xsd": "tkhaidkythue.xsd",
    "tkhaithue_hddt.xsd": "tkhaithue_hddt.xsd",
    "xmldsig-core-schema.xsd": "xmldsig_core_schema.xsd",
}


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def load(directory):
    files = sorted(directory.glob("*.xsd"))
    if len(files) != COUNT:
        raise ValueError(f"Expected {COUNT} pinned files, found {len(files)}.")
    contents = {}
    for p in files:
        if p.is_symlink() or not p.is_file() or not (0 < p.stat().st_size <= 2_000_000):
            raise ValueError(f"Unsupported schema file: {p.name}")
        if not re.fullmatch(r"[a-z0-9_]+\.xsd", p.name):
            raise ValueError(f"Unexpected schema filename: {p.name}")
        raw = p.read_bytes()
        if re.search(rb"<!DOCTYPE|<!ENTITY", raw, re.I):
            raise ValueError(f"DTD/entity declaration in {p.name}")
        contents[p.name] = raw
    actual = digest("".join(f"{name}\t{digest(raw)}\n" for name, raw in contents.items()).encode())
    if actual != PIN:
        raise ValueError("Schema inventory does not match the pinned HTKK 5.8.6 extraction.")
    return contents


def dependency(uri):
    # The pinned installer uses both slash styles for the same relative references.
    name = re.fullmatch(r"(?:\.\.[\\/])?([a-z0-9_.-]+\.xsd)", uri, flags=re.I)
    key = name.group(1).lower() if name else ""
    if key not in COMMON:
        raise ValueError("Unapproved XSD dependency")
    return COMMON[key]


def scan(contents):
    class OfflineResolver(etree.Resolver):
        def resolve(self, url, public_id, context):
            name = dependency(url)
            return self.resolve_string(contents[name], context)

    parser = etree.XMLParser(resolve_entities=False, no_network=True, load_dtd=False)
    parser.resolvers.add(OfflineResolver())
    ok = 0
    hold = []
    for name, raw in contents.items():
        try:
            doc = etree.fromstring(raw, parser)
            if doc.tag != XSD + "schema":
                raise ValueError("Unexpected XSD root")
            for link in doc.iter():
                if link.tag in LINK and link.get("schemaLocation"):
                    dependency(link.get("schemaLocation"))
            etree.XMLSchema(doc)
            ok += 1
        except (ValueError, etree.XMLSyntaxError, etree.XMLSchemaParseError) as e:
            last = getattr(e, "error_log", None)
            last = last.last_error if last is not None else None
            hold.append({"artifact": name, "category": last.type_name if last is not None else e.__class__.__name__})
    return {
        "version": "5.8.6",
        "inventory_sha256": PIN,
        "artifacts": len(contents),
        "compiled": ok,
        "needs_review": len(hold),
        "categories": dict(collections.Counter(x["category"] for x in hold)),
        "items_to_review": hold,
        "evidence_scope": "offline XSD compilation only; not HTKK Windows import or filing evidence",
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("schema_dir", type=Path)
    ap.add_argument("--strict", action="store_true", help="Return failure if any pinned schema cannot compile.")
    args = ap.parse_args()
    try:
        results = scan(load(args.schema_dir))
    except (OSError, ValueError) as e:
        ap.error(str(e))
    print(json.dumps(results, ensure_ascii=False, indent=2))
    return bool(args.strict and results["needs_review"])


if __name__ == "__main__":
    raise SystemExit(main())
