"""Synthetic XLSX contract evidence and independent point-in-time balances."""
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory
from openpyxl import Workbook,load_workbook

CHECK=Path(__file__).with_name("check-b01b-131-buckets.py")
META={"start":"2025-01-01","end":"2025-12-31","form":"B01B-DNN-TT133","currency":"VND",
      "scope":"RIENG","approved":True,"coverageConfirmed":True,"case131Only":True,
      "ordinaryCycleMonths":12,"entity":"SYNTH-B01","cashScope":"CUSTOMERS-131"}
P,Q="2024-12-31","2025-12-31"
BAL=[(P,"A","DR",90_000_000,"L24-A"),(P,"B","CR",20_000_000,"L24-B"),
     (Q,"A","DR",160_000_000,"L25-A"),(Q,"B","CR",40_000_000,"L25-B")]
DUE=[
 (P,"A","DR","A1","2025-12-31",70_000_000,"TRADE_RECEIVABLE","D1"),
 (P,"A","DR","A2","2026-01-01",20_000_000,"TRADE_RECEIVABLE","D2"),
 (P,"B","CR","B1","2025-07-01",15_000_000,"CUSTOMER_ADVANCE","D3"),
 (P,"B","CR","B2","2026-01-01",5_000_000,"CUSTOMER_ADVANCE","D4"),
 (Q,"A","DR","A3","2026-12-31",120_000_000,"TRADE_RECEIVABLE","D5"),
 (Q,"A","DR","A4","2027-01-01",40_000_000,"TRADE_RECEIVABLE","D6"),
 (Q,"B","CR","B3","2026-06-30",30_000_000,"CUSTOMER_ADVANCE","D7"),
 (Q,"B","CR","B4","2027-01-01",10_000_000,"CUSTOMER_ADVANCE","D8")]
REPORT={"131":(120_000_000,70_000_000),"211":(40_000_000,20_000_000),
        "412":(30_000_000,15_000_000),"422":(10_000_000,5_000_000)}


def make(path,name,header,rows,meta):
    w=Workbook()
    w.active.title="PhamVi"
    w.active.append(("key","value"))
    for pair in meta.items():
        w.active.append(pair)
    ws=w.create_sheet(name)
    ws.append(header)
    for row in rows:
        ws.append(row)
    w.save(path)


def test(d,name,*,balance=BAL,due=DUE,report=REPORT,error=None,scope=None):
    d=d/name
    d.mkdir()
    a,b,c,z=[d/(x+".xlsx") for x in ("ledger","maturities","report","output")]
    make(a,"SoDu131",("snapshot","customer","side","balanceVND","ledgerRef"),balance,dict(META,ref="LEDGER"))
    make(b,"KyHan131",("snapshot","customer","side","ref","dueDate","amountVND","nature","contractEvidence"),
         due,dict(META,ref="CONTRACT",**(scope or {})))
    make(c,"ChiTieu",("indicator","closingVND","openingVND"),[(k,*v) for k,v in report.items()],dict(META,ref="B01"))
    cmd=[executable,str(CHECK),*(str(x) for x in (a,b,c,z))]
    r=run(cmd,capture_output=True,text=True)
    if error:
        assert r.returncode==2 and not z.exists() and error in r.stderr,r.stderr
    else:
        assert r.returncode==0,r.stderr
        w=load_workbook(z)
        s=w["SoatXet"]
        assert {r[0].value:(r[2].value,r[4].value) for r in s.iter_rows(min_row=3)}==report
        assert all(c.data_type=="n" for r in s.iter_rows(min_row=3) for c in r[1:])
        assert [r[9] for r in list(w["DauVet"].values)[1:]]==(["131","211","412","422"]+
            (["211","211","412","422"] if name=="boundary-change" else ["131","211","412","422"]))
        w.close()
        static=z.read_bytes()
        assert run(cmd,capture_output=True).returncode==2 and z.read_bytes()==static
    print("PASS",name)


with TemporaryDirectory() as t:
    d=Path(t)
    test(d,"four-codes-both-periods")
    test(d,"wrong-end-buckets-same-total",report={**REPORT,"131":(40_000_000,70_000_000),"211":(120_000_000,20_000_000)},error="B01b [131]")
    test(d,"netted-advances-still-same-net",report={**REPORT,"131":(90_000_000,70_000_000),"412":(0,15_000_000)},error="B01b [131]")
    test(d,"opening-only-wrong",report={**REPORT,"422":(10_000_000,4_999_999)},error="B01b [422]")
    test(d,"missing-opening-contract",due=DUE[1:],error="Không khớp sổ")
    test(d,"missing-same-amount-wrong-customer",due=[(P,"X",*DUE[0][2:]),*DUE[1:]],error="Thiếu dòng sổ")
    test(d,"double-contract",due=[*DUE,DUE[-1]],error="trùng chứng từ")
    test(d,"wrong-advance-nature",due=[*DUE[:-1],(*DUE[-1][:6],"DEFERRED_REVENUE",DUE[-1][7])],error="Bản chất")
    test(d,"unknown-date",due=[(*DUE[0][:4],"CHUA-RO",*DUE[0][5:]),*DUE[1:]],error="Ngày")
    test(d,"other-entity",scope={"entity":"OTHER"},error="Sai đơn vị")
    test(d,"boundary-change",due=[*DUE[:4],(*DUE[4][:4],"2027-01-01",*DUE[4][5:]),*DUE[5:]],
         report={**REPORT,"131":(0,70_000_000),"211":(160_000_000,20_000_000)})
