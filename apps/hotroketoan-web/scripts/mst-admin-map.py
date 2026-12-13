"""Encode referenced public administrative units only; no worker data."""
import csv
import json
import sys
from collections import defaultdict

groups = defaultdict(list)
with open(sys.argv[1], encoding="utf-8-sig", newline="") as f:
    for r in csv.DictReader(f):
        source = tuple(r[k].strip() for k in ("tinh_cu", "huyen_cu", "xa_cu"))
        target = tuple(r[k].strip() for k in ("tinh_moi", "xa_moi"))
        if not all(source):
            continue
        ok = (
            r["phan"] == "toan_bo" and r["bi_chia"] == "0" and all(target)
            and r["nghi_quyet"] in {f"{i}/NQ-UBTVQH15" for i in range(1654, 1688)}
        )
        groups[source].append(target if ok else None)
ids = {}
def intern(value):
    if value not in ids:
        ids[value] = len(ids)
    return ids[value]
rows = []
for source, targets in sorted(groups.items()):
    distinct = set(targets)
    result = next(iter(distinct)) if len(distinct) == 1 else None
    row = [intern(s) for s in source]
    row.extend(intern(s) for s in result) if result else row.extend([-1, -1])
    rows.append(row)
with open(sys.argv[2], "w", encoding="utf-8") as f:
    f.write("'use strict';\n// Dorabot, CC BY 4.0. https://github.com/Dorabot-io/sap-nhap-2025 ; compiled, limited to unambiguous whole transfers.\n")
    f.write("const MstAdminMap="+json.dumps([list(ids),rows],ensure_ascii=False,separators=(",",":"))+";\n")
    f.write("if(typeof module!=='undefined')module.exports=MstAdminMap;\n")
