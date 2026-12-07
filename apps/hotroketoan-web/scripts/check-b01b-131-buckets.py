"""Independent check of four TT133 B01b-DNN 2025 indicators, not a filing template."""
from argparse import ArgumentParser
from collections import defaultdict
from datetime import date
from importlib import import_module
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile
from openpyxl import Workbook
from openpyxl.utils.exceptions import InvalidFileException

reader=import_module("check-b03-financing-cash")
common=reader.shared
SCOPE={**common.SCOPE,"form":"B01B-DNN-TT133","case131Only":True,"ordinaryCycleMonths":12}
SNAPSHOTS={"2024-12-31":"2025-12-31","2025-12-31":"2026-12-31"}
CODE={("DR","short"):"131",("DR","long"):"211",("CR","short"):"412",("CR","long"):"422"}
H={
    "SoDu131":("snapshot","customer","side","balanceVND","ledgerRef"),
    "KyHan131":("snapshot","customer","side","ref","dueDate","amountVND","nature","contractEvidence"),
    "ChiTieu":("indicator","closingVND","openingVND"),
}


def key(at,customer,side):
    if at not in SNAPSHOTS or side not in ("DR","CR"):
        raise ValueError("Sai ngày chốt hoặc bên Nợ/Có")
    return at,common.identifier(customer),side


def check(ledger,maturity,report,out):
    if out.suffix.lower()!=".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Chọn tên XLSX mới, không ghi đè")
    parts=[reader.read_source(p,(n,),headers=H,required=SCOPE)
           for p,n in zip((ledger,maturity,report),H)]
    for k in ("entity","cashScope"):
        if len({p[0][k] for p in parts})!=1:
            raise ValueError("Sai đơn vị hoặc phạm vi")
    if len({p[0]["ref"] for p in parts})!=3 or len({p[1] for p in parts})!=3:
        raise ValueError("Ba nguồn phải riêng")
    balance,customer_snap={},set()
    for row in parts[0][2]["SoDu131"]:
        k=key(*(c.value for c in row[:3]))
        if k[:2] in customer_snap:
            raise ValueError("Trùng khách hàng/kỳ hoặc hai bên Nợ/Có cho cùng khách ngoài phạm vi")
        customer_snap.add(k[:2])
        balance[k]=(common.money(row[3]),common.identifier(row[4].value))
    if {k[0] for k in balance}!=set(SNAPSHOTS):
        raise ValueError("Thiếu sổ đối chứng đầu năm hoặc cuối năm")
    totals=defaultdict(int)
    buckets={(s,b):0 for s in SNAPSHOTS for b in CODE.values()}
    detail=[]
    seen=set()
    for row in parts[1][2]["KyHan131"]:
        k=key(*(c.value for c in row[:3]))
        ref=common.identifier(row[3].value)
        due=row[4].value
        nature=row[6].value
        proof=common.identifier(row[7].value)
        if k not in balance or (k[0],ref) in seen:
            raise ValueError("Thiếu dòng sổ chi tiết tương ứng hoặc trùng chứng từ kỳ hạn")
        try:
            date_ok=isinstance(due,str) and date.fromisoformat(due).isoformat()==due
        except ValueError:
            date_ok=False
        if not date_ok:
            raise ValueError("Ngày hợp đồng chưa có hoặc không đúng ISO")
        if nature!=("TRADE_RECEIVABLE" if k[2]=="DR" else "CUSTOMER_ADVANCE"):
            raise ValueError("Bản chất không phải phải thu bán hàng hoặc khách ứng trước")
        amount=common.money(row[5])
        seen.add((k[0],ref))
        totals[k]+=amount
        bucket=CODE[k[2],"short" if due<=SNAPSHOTS[k[0]] else "long"]
        buckets[k[0],bucket]+=amount
        detail.append((*k,ref,due,amount,nature,proof,balance[k][1],bucket))
    if set(totals)!=set(balance) or any(totals[k]!=v[0] for k,v in balance.items()):
        raise ValueError("Không khớp sổ và kỳ hạn theo đúng khách, ngày và bên Nợ/Có")
    declared={}
    for code,closing,opening in parts[2][2]["ChiTieu"]:
        if code.value not in CODE.values() or code.value in declared:
            raise ValueError("Sai mã B01b hoặc chỉ tiêu bị trùng")
        declared[code.value]=(common.money(closing,0),common.money(opening,0))
    if set(declared)!=set(CODE.values()):
        raise ValueError("Thiếu chỉ tiêu; số 0 cũng cần được ghi")
    expected={b:(buckets["2025-12-31",b],buckets["2024-12-31",b]) for b in CODE.values()}
    for b,(closing,opening) in expected.items():
        if declared[b]!=(closing,opening) or max(closing,opening)>common.MAX:
            raise ValueError(f"B01b [{b}] cuối/đầu kỳ khai {declared[b]}, đối chứng {(closing,opening)} VND")
    w=Workbook()
    ws=w.active
    ws.title="SoatXet"
    ws.append(("B01b-DNN TT133 2025 | Riêng 4 chỉ tiêu từ TK131 | Không phải mẫu nộp",))
    ws.append(("Chỉ tiêu","Cuối kỳ bản soát","Cuối kỳ đối chứng","Đầu kỳ bản soát","Đầu kỳ đối chứng"))
    for b,(closing,opening) in expected.items():
        ws.append((b,declared[b][0],closing,declared[b][1],opening))
    ws=w.create_sheet("DauVet")
    ws.append((*H["KyHan131"],"Sổ chi tiết","Chỉ tiêu"))
    for row in detail:
        ws.append(row)
    ws=w.create_sheet("Nguon")
    ws.append(("Mã","SHA-256"))
    for meta,sha,_ in parts:
        ws.append((meta["ref"],sha))
    b=BytesIO()
    w.save(b)
    with out.open("xb") as f:
        f.write(b.getbuffer())


if __name__=="__main__":
    p=ArgumentParser(description=__doc__)
    for k in ("ledger","maturity","report","out"):
        p.add_argument(k,type=Path)
    a=p.parse_args()
    try:
        check(a.ledger,a.maturity,a.report,a.out)
    except (ValueError,OSError,BadZipFile,InvalidFileException) as e:
        p.exit(2,f"Chưa đạt: {e}\n")
