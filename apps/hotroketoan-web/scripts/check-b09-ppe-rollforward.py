"""Internal FY2025 TT133 B09 tangible fixed assets vs B01a, tangible-only entity."""
from argparse import ArgumentParser
from collections import defaultdict
from datetime import date as iso_date
from importlib import import_module
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile

from openpyxl import Workbook
from openpyxl.utils.exceptions import InvalidFileException

reader=import_module("check-b03-financing-cash")
common=reader.shared
SCOPE={**common.SCOPE,"form":"B09-DNN-TT133-PPE","goingConcern":True,"tangibleOnly":True}
KEYS=("GROSS","ACCUM","NET")
CODES=("150","151","152")
HEADERS={
    "SoTaiSan":("asset","openingGross","openingAccum","openingRef"),
    "BienDong":("voucher","asset","date","type","grossVND","accumVND"),
    "ThuyetMinh":("line","openingVND","increaseVND","decreaseVND","closingVND"),
    "ChiTieu":("indicator","closingVND","openingVND"),
}


def verify(ledger,note,b01,out):
    if out.suffix.lower()!=".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Cần tên Excel đầu ra mới")
    p=[reader.read_source(f,n,headers=HEADERS,required=SCOPE) for f,n in
       ((ledger,("SoTaiSan","BienDong")),(note,("ThuyetMinh",)),(b01,("ChiTieu",)))]
    if any(len({s[0][k] for s in p})!=1 for k in ("entity","cashScope")):
        raise ValueError("Sai đơn vị/phạm vi")
    if len({s[0]["ref"] for s in p})!=3 or len({s[1] for s in p})!=3:
        raise ValueError("Cần ba nguồn riêng")
    assets,frames={},defaultdict(lambda:[0,0])
    for a,g,h,ref in p[0][2]["SoTaiSan"]:
        key=common.identifier(a.value)
        if key in assets:
            raise ValueError("Trùng tài sản trong sổ đầu kỳ")
        assets[key]=[common.money(g,0),common.money(h,0)]
        common.identifier(ref.value)
        if assets[key][1]>assets[key][0]:
            raise ValueError("Hao mòn đầu kỳ vượt nguyên giá")
    if not assets:
        raise ValueError("Thiếu sổ đầu kỳ")
    for g,h in assets.values():
        frames["open"][0]+=g
        frames["open"][1]+=h
    trace,ids,events,asset_days=[],set(),[],set()
    for v,a,day,typ,g,h in p[0][2]["BienDong"]:
        key=common.identifier(v.value)
        if key in ids:
            raise ValueError("Trùng chứng từ tài sản")
        ids.add(key)
        day=day.value
        asset=common.identifier(a.value)
        if not isinstance(day,str) or iso_date.fromisoformat(day).isoformat()!=day or not common.SCOPE["start"]<=day<=common.SCOPE["end"]:
            raise ValueError("Ngày chứng từ nằm ngoài kỳ hoặc không đúng ISO")
        if (asset,day) in asset_days:
            raise ValueError("Thiếu thứ tự bút toán trong ngày cho cùng tài sản")
        asset_days.add((asset,day))
        events.append((day,key,asset,typ.value,common.money(g,0),common.money(h,0)))
    for date,v,a,typ,g,h in sorted(events):
        before=assets.get(a)
        if typ=="BUY" and g>0 and h==0 and before is None:
            assets[a]=[g,0]
            column="inc"
        elif typ=="DEPR" and g==0 and h>0 and before and before[0]>0 and before[1]+h<=before[0]:
            before[1]+=h
            column="inc"
        elif typ=="DISPOSE" and g>0 and before==[g,h]:
            assets[a]=[0,0]
            column="dec"
        else:
            raise ValueError("Chứng từ không khớp tình trạng tài sản: "+v)
        frames[column][0]+=g
        frames[column][1]+=h
        trace.append((v,a,date,typ,g,h,*assets[a]))
    for g,h in assets.values():
        frames["end"][0]+=g
        frames["end"][1]+=h
    grid=list(zip(*(tuple([g,h,g-h]) for g,h in (frames[k] for k in ("open","inc","dec","end")))))
    expected=dict(zip(KEYS,grid))
    raw_note={}
    for key,*cells in p[1][2]["ThuyetMinh"]:
        if key.value not in KEYS or key.value in raw_note:
            raise ValueError("Mã dòng B09 không hợp lệ hoặc trùng")
        raw_note[key.value]=tuple(common.money(c,-common.MAX if key.value=="NET" else 0) for c in cells)
    raw_b01={}
    for key,*cells in p[2][2]["ChiTieu"]:
        if key.value not in CODES or key.value in raw_b01:
            raise ValueError("Mã B01a không hợp lệ hoặc trùng")
        raw_b01[key.value]=tuple(common.money(c,-common.MAX if key.value=="152" else 0) for c in cells)
    b01_expected={"150":(grid[2][3],grid[2][0]),"151":(grid[0][3],grid[0][0]),"152":(-grid[1][3],-grid[1][0])}
    for label,raw,oracle in (("B09",raw_note,expected),("B01a",raw_b01,b01_expected)):
        for key,nums in oracle.items():
            if raw.get(key)!=nums or any(abs(n)>common.MAX for n in nums):
                raise ValueError(f"{label} [{key}]: khai {raw.get(key)}, đối chứng {nums}")
    b=Workbook()
    ws=b.active
    ws.title="SoatB09"
    ws.append(("TSCĐ hữu hình giả lập | FY2025 | Bản soát xét, không phải mẫu nộp",))
    ws.append(("Dòng","Đầu","Tăng","Giảm","Cuối"))
    for k,nums in expected.items(): ws.append((k,*nums))
    ws=b.create_sheet("SoatB01a")
    ws.append(("Chỉ tiêu","Cuối","Đầu"))
    for k,nums in b01_expected.items(): ws.append((k,*nums))
    ws=b.create_sheet("DauVet")
    ws.append(("Chứng từ","Tài sản","Ngày","Loại","Nguyên giá","Hao mòn","Nguyên giá sau","Hao mòn sau"))
    for row in trace: ws.append(row)
    ws=b.create_sheet("Nguon")
    ws.append(("Mã","SHA-256"))
    for meta,sha,_ in p: ws.append((meta["ref"],sha))
    data=BytesIO()
    b.save(data)
    with out.open("xb") as f: f.write(data.getbuffer())


if __name__=="__main__":
    parser=ArgumentParser(description=__doc__)
    for name in ("ledger","note","b01","out"): parser.add_argument(name,type=Path)
    a=parser.parse_args()
    try: verify(a.ledger,a.note,a.b01,a.out)
    except (ValueError,InvalidFileException,OSError,BadZipFile) as e:
        parser.exit(2,f"Chưa đạt: {e}\n")
