"""TT133 FY2025 direct lender settlement, isolated internal B03 check."""
from argparse import ArgumentParser
from hashlib import sha256
from datetime import date
from importlib import import_module
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile, ZipFile
from openpyxl import Workbook, load_workbook
from openpyxl.utils.exceptions import InvalidFileException

common = import_module("check-b03-trade-cash")
TABLES = {
    "GiaiNgan": ("paymentId","date","supplier","amountVND","instruction"),
    "TatToan": ("paymentId","date","supplier","amountVND","purpose","voucher"),
    "ChiTieu": ("indicator","currentVND")
}
SCOPE = {**common.SCOPE, "directOnly": True}
CODES = ("02","20","21","30","33","40","50")


def source(path, sheet):
    if path.suffix.lower() != ".xlsx" or not path.is_file() or path.stat().st_size > 5_000_000:
        raise ValueError("Chỉ nhận XLSX tối đa 5 MB")
    raw = path.read_bytes()
    with ZipFile(BytesIO(raw)) as z:
        if len(z.infolist()) > 160 or sum(x.file_size for x in z.infolist()) > 20_000_000:
            raise ValueError("Vượt giới hạn workbook")
    w = load_workbook(BytesIO(raw), keep_links=False)
    try:
        if set(w.sheetnames) != {"PhamVi",sheet}:
            raise ValueError("Sai bộ sheet")
        meta = {}
        for k,v in common.table(w["PhamVi"],("key","value")):
            if not isinstance(k.value,str) or k.value in meta:
                raise ValueError("Sai hoặc trùng khóa phạm vi")
            meta[k.value]=v.value
        if set(meta) != set(SCOPE) | {"entity","ref","cashScope"} or any(
            type(meta[k]) is not type(v) or meta[k] != v for k,v in SCOPE.items()
        ):
            raise ValueError("Chỉ kiểm riêng kỳ 2025 và nguồn vay trả thẳng được xác nhận đầy đủ")
        for k in ("entity","ref","cashScope"):
            common.identifier(meta[k])
        return meta, sha256(raw).hexdigest(), list(common.table(w[sheet], TABLES[sheet]))
    finally:
        w.close()


def movement(row):
    key, at, supplier = (c.value for c in row[:3])
    if not isinstance(at,str) or date.fromisoformat(at).isoformat()!=at or not SCOPE["start"]<=at<=SCOPE["end"]:
        raise ValueError("Ngày thanh toán sai kỳ")
    return common.identifier(key),(at,common.identifier(supplier),common.money(row[3]))


def run(lender, paid, report, out):
    if out.suffix.lower() != ".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Cần tên XLSX mới, không ghi đè")
    sources=[source(p,n) for p,n in zip((lender,paid,report),TABLES)]
    if any(len({x[0][k] for x in sources})!=1 for k in ("entity","cashScope")):
        raise ValueError("Khác phạm vi hoặc đơn vị")
    if len({x[0]["ref"] for x in sources})!=3 or len({x[1] for x in sources})!=3:
        raise ValueError("Ba nguồn phải riêng biệt")
    actual={}
    for row in sources[0][2]:
        key,rec=movement(row)
        if key in actual:
            raise ValueError("Trùng giải ngân")
        actual[key]=(rec,common.identifier(row[4].value))
    if not actual:
        raise ValueError("Thiếu chứng từ bên cho vay")
    seen, detail=set(), []
    expected=dict.fromkeys(CODES,0)
    for row in sources[1][2]:
        key,rec=movement(row)
        cls={"TRADE":"02","CAPEX":"21"}.get(row[4].value)
        voucher=common.identifier(row[5].value)
        if not cls:
            raise ValueError("Chưa duyệt bản chất nhà cung cấp")
        if key in seen or key not in actual or rec!=actual[key][0]:
            raise ValueError("Trùng hoặc lệch ngày, bên nhận hoặc tiền so với chứng từ giải ngân")
        seen.add(key)
        expected[cls]-=rec[2]
        expected["33"]+=rec[2]
        detail.append((key,*rec,actual[key][1],voucher,cls,"33"))
    if seen!=set(actual):
        raise ValueError("Chưa đủ chứng từ đối ứng ở nhà cung cấp")
    expected["20"]=expected["02"]
    expected["30"]=expected["21"]
    expected["40"]=expected["33"]
    expected["50"]=expected["20"]+expected["30"]+expected["40"]
    declared={}
    for a,b in sources[2][2]:
        if a.value not in CODES or a.value in declared:
            raise ValueError("Mã B03 trùng hoặc ngoài phạm vi")
        declared[a.value]=common.money(b,-common.MAX)
    if set(declared)!=set(CODES):
        raise ValueError("Thiếu chỉ tiêu; xác nhận 0 cho số thuần")
    for k in CODES:
        if declared[k]!=expected[k] or abs(expected[k])>common.MAX:
            raise ValueError(f"B03 [{k}] khai {declared[k]}, đối chứng {expected[k]} VND")
    w=Workbook()
    ws=w.active; ws.title="SoatXet"
    ws.append(("B03-DNN TT133 2025 | Riêng giao dịch vay trả thẳng | Không phải mẫu nộp",))
    ws.append(("Chỉ tiêu","Bản kiểm","Đối chứng","Chênh lệch"))
    for k in CODES:
        ws.append((k,declared[k],expected[k],0))
    ws=w.create_sheet("ChiTiet")
    ws.append(("Mã giải ngân","Ngày","Nhà cung cấp","Số thanh toán","Chứng từ bên cho vay","Chứng từ đối ứng","Mã chi","Mã thu"))
    for row in detail:
        ws.append(row)
    ws=w.create_sheet("DauVet")
    ws.append(("Nguồn","Mã nguồn","SHA-256"))
    for label,(meta,digest,_) in zip(TABLES,sources):
        ws.append((label,meta["ref"],digest))
    binary=BytesIO();w.save(binary)
    with out.open("xb") as f:
        f.write(binary.getbuffer())


if __name__=="__main__":
    cli=ArgumentParser(description=__doc__)
    for k in ("lender","paid","report","out"):
        cli.add_argument(k,type=Path)
    a=cli.parse_args()
    try:
        run(a.lender,a.paid,a.report,a.out)
    except (ValueError,OSError,BadZipFile,InvalidFileException) as e:
        cli.exit(2,f"Chưa đạt: {e}\n")
