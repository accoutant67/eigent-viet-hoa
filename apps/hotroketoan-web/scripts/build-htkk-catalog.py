#!/usr/bin/env python3
"""Generate public metadata only from the pinned menu of HTKK 5.8.6."""
import argparse
import hashlib
import json
from pathlib import Path
from xml.etree import ElementTree as E

PIN='6e2cd93cc0f388fd79b51018453c1d865d4727de2c7bece48be2ffb02466bc66'
ap=argparse.ArgumentParser()
ap.add_argument('menu',type=Path)
ap.add_argument('output',type=Path)
a=ap.parse_args()
raw=a.menu.read_bytes()
if hashlib.sha256(raw).hexdigest()!=PIN:
    ap.error('Only the pinned official HTKK 5.8.6 metadata file is supported.')
root=E.fromstring(raw)
groups={x.get('ID'):x.get('Caption','') for x in root.findall('Menu')}
records=[]
for m in root.findall('Menu'):
    if 'MaToKhai' not in m.attrib:
        continue
    for v in m.findall('Validity'):
        records.append({
         'id':m.get('ID',''),'code':m.get('MaToKhai',''),'group':groups.get(m.get('ParentID'),'Khác'),
         'title':m.get('Caption',''),'legal':m.get('MoTaBieuMau','').strip(),'version':m.get('VersionXML',''),
         'from':v.get('StartDate',''),'to':v.get('EndDate',''),
         'sheets':[s.get('SheetName') or s.get('Caption','') for s in v.findall('Sheet') if s.get('SheetName') or s.get('Caption')],
        })
assert len(records)==260 and len({(x['id'],x['from']) for x in records})==260
assert all(x['id'] and x['title'] and x['group'] for x in records)
out="'use strict';\n// Public form metadata; not an export from any company.\nconst HTKK_CATALOG="+json.dumps(records,ensure_ascii=False,separators=(',',':'))+";\nif(typeof module!=='undefined')module.exports=HTKK_CATALOG;\n"
a.output.write_text(out,encoding='utf-8')
print('Generated',len(records),'records; menu',PIN)
