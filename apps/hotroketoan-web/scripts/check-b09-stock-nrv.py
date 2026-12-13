"""TT133 FY2025 B09 V.4 and B01a review: isolated inventory held for ordinary sale."""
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
SCOPE={**base.SCOPE,"form":"B09-DNN-TT133-STOCK","goingConcern":True,"heldForOrdinarySaleOnly":True}
P,Q="2024-12-31","2025-12-31"
DETAIL=("151","152","153","154","155","156","157")
H={
    "TonKho":("snapshot","sku","ledgerAccount","units","costPerUnit","inventoryEvidence"),
    "DinhGia":("snapshot","sku","salePrice","completionCost","sellingCost","valuationEvidence"),
    "B09":("line","closing","opening"),
    "B01a":("line","closing","opening"),
}


def audit(stock,values,draft,out):
    if out.suffix.lower()!=".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Cần một tên Excel đầu ra mới")
    origins=[reader.read_source(p,n,headers=H,required=SCOPE) for p,n in
             ((stock,("TonKho",)),(values,("DinhGia",)),(draft,("B09","B01a")))]
    for field in ("entity","cashScope"):
        if len({o[0][field] for o in origins})!=1:
            raise ValueError("Sai đơn vị hoặc phạm vi")
    if len({o[0]["ref"] for o in origins})!=3 or len({o[1] for o in origins})!=3:
        raise ValueError("Cần nguồn sổ, định giá và báo cáo riêng")
    led={}
    for s,key,account,units,cost,proof in origins[0][2]["TonKho"]:
        snap,sku=s.value,base.identifier(key.value)
        if snap not in (P,Q) or (snap,sku) in led or account.value not in ("155","156","157"):
            raise ValueError("Sai ngày, trùng mã hàng hoặc TK ngoài phạm vi kiểm")
        led[snap,sku]=(account.value,base.money(units),base.money(cost,0),base.identifier(proof.value))
    if {k[0] for k in led}!={P,Q}:
        raise ValueError("Thiếu sổ ảnh chụp đầu hoặc cuối")
    seen=set()
    trace=[]
    gross=defaultdict(int)
    nrv_reserve=defaultdict(int)
    for s,key,price,completion,selling,valuation in origins[1][2]["DinhGia"]:
        k=(s.value,base.identifier(key.value))
        if k not in led or k in seen:
            raise ValueError("Dòng định giá trùng hoặc không có sổ đúng mã hàng/kỳ")
        seen.add(k)
        acct,q,cost,stock_ref=led[k]
        sale,finish,sell=(base.money(c,0) for c in (price,completion,selling))
        net_unit=sale-finish-sell
        total=q*cost
        provision=q*max(0,cost-net_unit)
        if net_unit<0 or max(total,provision)>base.MAX:
            raise ValueError("Giá trị thuần âm hoặc trị số vượt phạm vi kiểm")
        gross[k[0],acct]+=total
        nrv_reserve[k[0]]+=provision
        trace.append((*k,acct,q,cost,sale,finish,sell,net_unit,total,provision,total-provision,
                      stock_ref,base.identifier(valuation.value)))
    if seen!=set(led):
        raise ValueError("Thiếu định giá cho mã hàng/kỳ; không lấy 0")
    notes={acc:(gross[Q,acc],gross[P,acc]) for acc in DETAIL}
    c,p=(sum(gross[s,acc] for acc in DETAIL) for s in (Q,P))
    rc,rp=(nrv_reserve[s] for s in (Q,P))
    notes["TOTAL"]=(c,p)
    form={"140":(c-rc,p-rp),"141":(c,p),"142":(-rc,-rp)}
    for name,mapping in (("B09",notes),("B01a",form)):
        declared={}
        for k,a,b in origins[2][2][name]:
            if k.value not in mapping or k.value in declared:
                raise ValueError("Sai mã/dòng trùng: "+name)
            low=-base.MAX if (name,k.value)==("B01a","142") else 0
            declared[k.value]=(base.money(a,low),base.money(b,low))
        for k,totals in mapping.items():
            if declared.get(k)!=totals or max(map(abs,totals))>base.MAX:
                raise ValueError(f"{name} [{k}]: khai {declared.get(k)}, đối chứng {totals}")
    wb=Workbook()
    ws=wb.active
    ws.title="SoatB09"
    ws.append(("TT133 2025 | Số chi tiết hàng tồn kho | Không phải mẫu nộp",))
    for k,v in notes.items(): ws.append((k,*v))
    ws=wb.create_sheet("SoatB01a")
    ws.append(("Mã","Cuối","Đầu"))
    for k,v in form.items(): ws.append((k,*v))
    ws=wb.create_sheet("DauVet")
    ws.append(("Kỳ","Mã","TK","SL","Giá gốc đơn vị","Giá bán","Chi phí hoàn thành",
               "Chi phí bán","GT thuần đơn vị","Giá gốc","Dự phòng","Giá trị còn lại","Sổ","Định giá"))
    for row in trace: ws.append(row)
    ws=wb.create_sheet("Nguon")
    ws.append(("Nguồn","SHA-256"))
    for meta,sha,_ in origins: ws.append((meta["ref"],sha))
    buf=BytesIO()
    wb.save(buf)
    with out.open("xb") as f: f.write(buf.getbuffer())


if __name__=="__main__":
    parser=ArgumentParser(description=__doc__)
    for name in ("stock","valuation","draft","out"): parser.add_argument(name,type=Path)
    a=parser.parse_args()
    try: audit(a.stock,a.valuation,a.draft,a.out)
    except (ValueError,InvalidFileException,OSError,BadZipFile) as e:
        parser.exit(2,f"Chưa đạt: {e}\n")
