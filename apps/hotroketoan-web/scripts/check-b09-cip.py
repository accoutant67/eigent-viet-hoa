"""TT133 FY2025 B09-DNN V.7 and B01a [170], from scoped, approved XLSX evidence."""
from argparse import ArgumentParser
from collections import defaultdict
from importlib import import_module
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile

from openpyxl import Workbook
from openpyxl.utils.exceptions import InvalidFileException

reader = import_module("check-b03-financing-cash")
base = reader.shared
SCOPE = {**base.SCOPE, "form": "B09-DNN-TT133-CIP", "goingConcern": True, "simple241": True}
ACCOUNTS = ("2411", "2412", "2413")
HEADERS = {
    "So241": ("project", "account", "opening", "additions", "transferred", "closing", "ledgerRef"),
    "BanGiao": ("project", "phase", "approvedTransfer", "evidenceRef"),
    "B09": ("line", "closing", "opening"),
    "B01a": ("line", "closing", "opening"),
}


def compare(rows, expected, sheet):
    values = {}
    for k,c,o in rows:
        if k.value not in expected or k.value in values:
            raise ValueError(f"{sheet}: sai hoặc trùng chỉ tiêu {k.value}")
        values[k.value] = (base.money(c,0),base.money(o,0))
    for k, v in expected.items():
        if values.get(k)!=v:
            raise ValueError(f"{sheet} [{k}]: khai {values.get(k)}, đối chứng {v}")


def audit(ledger, acceptance, report, output):
    if output.suffix.lower()!=".xlsx" or output.exists() or output.is_symlink():
        raise ValueError("Cần XLSX đầu ra mới")
    inputs = [reader.read_source(p, names, headers=HEADERS, required=SCOPE) for p,names in
              ((ledger,("So241",)),(acceptance,("BanGiao",)),(report,("B09","B01a")))]
    for key in ("entity","cashScope"):
        if len({x[0][key] for x in inputs})!=1:
            raise ValueError("Sai đơn vị hoặc phạm vi")
    if len({x[0]["ref"] for x in inputs})!=3:
        raise ValueError("Cần ba nguồn riêng")
    handover = {}
    for ident, phase, amount, evidence in inputs[1][2]["BanGiao"]:
        key = base.identifier(ident.value)
        if key in handover or phase.value not in ("RETAINED","PARTIAL","COMPLETE"):
            raise ValueError("Trùng hoặc sai trạng thái bàn giao")
        approved = base.money(amount,0)
        if (phase.value=="RETAINED")!=(approved==0):
            raise ValueError("Trạng thái bàn giao không khớp số đã duyệt")
        handover[key] = (phase.value,approved,base.identifier(evidence.value))
    distinct = set()
    totals = defaultdict(lambda:[0,0])
    trace = []
    for ident,account,o,a,t,c,ref in inputs[0][2]["So241"]:
        key = base.identifier(ident.value)
        if key in distinct or key not in handover or account.value not in ACCOUNTS:
            raise ValueError("Trùng dự án, thiếu đối chứng hoặc TK ngoài phạm vi")
        distinct.add(key)
        opening,additions,transferred,closing = (base.money(x,0) for x in (o,a,t,c))
        if opening+additions-transferred!=closing:
            raise ValueError(f"Số dư TK241 không nối được: {key}")
        phase, approved, evidence = handover[key]
        if transferred!=approved or (phase=="COMPLETE" and closing!=0) or (phase=="PARTIAL" and closing==0):
            raise ValueError(f"Bàn giao không khớp với TK241: {key}")
        sums = totals[account.value]
        sums[0]+=closing
        sums[1]+=opening
        trace.append((key,account.value,opening,additions,transferred,closing,phase,
                      base.identifier(ref.value),evidence))
    if not distinct or set(handover)!=distinct:
        raise ValueError("Có đối chứng nhưng thiếu dự án trên sổ")
    expected = {k:tuple(totals[k]) for k in ACCOUNTS}
    expected["TOTAL"] = tuple(sum(v) for v in zip(*expected.values()))
    if max(expected["TOTAL"])>base.MAX:
        raise ValueError("Tổng VND vượt phạm vi")
    compare(inputs[2][2]["B09"],expected,"B09")
    compare(inputs[2][2]["B01a"],{"170":expected["TOTAL"]},"B01a")
    w=Workbook()
    w.active.title="SoatB09"
    for sheet,data in ((w.active,expected),(w.create_sheet("SoatB01a"),{"170":expected["TOTAL"]})):
        sheet.append(("Chỉ soát xét, không phải mẫu nộp","Cuối năm","Đầu năm"))
        for key, values in data.items():
            sheet.append((key,*values))
    sheet=w.create_sheet("DauVet")
    sheet.append(("Dự án","TK","Đầu","Tăng","Bàn giao","Cuối","Giai đoạn","Sổ","Biên bản"))
    for row in trace:
        sheet.append(row)
    sheet=w.create_sheet("Nguon")
    sheet.append(("Nguồn","SHA-256"))
    for meta,sha,_ in inputs:
        sheet.append((meta["ref"],sha))
    out=BytesIO()
    w.save(out)
    with output.open("xb") as target:
        target.write(out.getbuffer())


if __name__=="__main__":
    p=ArgumentParser(description=__doc__)
    for key in ("ledger","acceptance","report","output"):
        p.add_argument(key,type=Path)
    try:
        audit(**vars(p.parse_args()))
    except (ValueError,InvalidFileException,BadZipFile,OSError) as e:
        p.exit(2,f"Chưa đạt: {e}\n")
