"""Three synthetic native XLSX sources, including independently declared B01b values."""
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory

from openpyxl import Workbook, load_workbook

CHECK = Path(__file__).with_name("check-b01b-131-buckets.py")
OPEN, CLOSE = "2024-12-31", "2025-12-31"
SCOPE = dict(start="2025-01-01", end=CLOSE, form="B01B-DNN-TT133", currency="VND",
             scope="RIENG", approved=True, coverageConfirmed=True, case331Only=True,
             ordinaryCycleMonths=12, entity="SYNTH-SUPPLIERS", cashScope="TK331")
# Supplier A received advances for goods/services; supplier B is owed trade invoices.
LEDGER = [(OPEN,"A","DR",27_000_000,"A24"),(OPEN,"B","CR",83_000_000,"B24"),
          (CLOSE,"A","DR",56_000_000,"A25"),(CLOSE,"B","CR",150_000_000,"B25")]
EVIDENCE = [
    (OPEN,"A","DR","ADV01","2025-12-31",19_000_000,"SUPPLIER_ADVANCE","DELIVERY-1"),
    (OPEN,"A","DR","ADV02","2026-01-01",8_000_000,"SUPPLIER_ADVANCE","DELIVERY-2"),
    (OPEN,"B","CR","INV01","2025-09-01",60_000_000,"TRADE_PAYABLE","TERM-1"),
    (OPEN,"B","CR","INV02","2026-01-15",23_000_000,"TRADE_PAYABLE","TERM-2"),
    (CLOSE,"A","DR","ADV03","2026-12-31",41_000_000,"SUPPLIER_ADVANCE","DELIVERY-3"),
    (CLOSE,"A","DR","ADV04","2027-01-12",15_000_000,"SUPPLIER_ADVANCE","DELIVERY-4"),
    (CLOSE,"B","CR","INV03","2026-12-31",95_000_000,"TRADE_PAYABLE","TERM-3"),
    (CLOSE,"B","CR","INV04","2027-01-01",55_000_000,"TRADE_PAYABLE","TERM-4"),
]
EXPECTED={"132":(41_000_000,19_000_000),"212":(15_000_000,8_000_000),
          "411":(95_000_000,60_000_000),"421":(55_000_000,23_000_000)}


def source(path, name, header, rows, **overrides):
    w=Workbook()
    w.active.title="PhamVi"
    w.active.append(("key","value"))
    for item in dict(SCOPE,ref=name.upper(),**overrides).items():
        w.active.append(item)
    s=w.create_sheet(name)
    s.append(header)
    for row in rows:
        s.append(row)
    w.save(path)
    w.close()


def test(root, name, *, inputs=EVIDENCE, totals=EXPECTED, ledger=LEDGER, error=None,
         meta=None, account="331", trace=("132","212","411","421")*2):
    folder=root/name
    folder.mkdir()
    a,b,c,out=(folder/f"{k}.xlsx" for k in ("ledger","contract","report","review"))
    source(a,"SoDu331",("snapshot","supplier","side","balanceVND","ledgerRef"),ledger)
    source(b,"KyHan331",("snapshot","supplier","side","ref","dueDate","amountVND","nature","contractEvidence"),
           inputs,**(meta or {}))
    source(c,"ChiTieu",("indicator","closingVND","openingVND"),[(k,*v) for k,v in totals.items()])
    r=run([executable,str(CHECK),"--account",account,*map(str,(a,b,c,out))],capture_output=True,text=True)
    if error:
        assert r.returncode==2 and error in r.stderr and not out.exists(),r.stderr
    else:
        assert r.returncode==0,r.stderr
        with out.open("rb") as f:
            w=load_workbook(f)
            assert "TK331" in w["SoatXet"]["A1"].value
            rows=list(w["SoatXet"].iter_rows(min_row=3))
            assert all(cell.data_type=="n" for row in rows for cell in row[1:])
            assert {row[0].value:(row[2].value,row[4].value) for row in rows}==totals
            assert tuple(row[9] for row in list(w["DauVet"].values)[1:])==trace
            w.close()
    print("PASS",name)


if __name__=="__main__":
    with TemporaryDirectory() as t:
        d=Path(t)
        test(d,"opening-closing-four-codes")
        test(d,"netted-across-suppliers",totals={**EXPECTED,"132":(0,19_000_000),"411":(54_000_000,60_000_000)},error="[132]")
        test(d,"reversed-liability-maturities",totals={**EXPECTED,"411":(55_000_000,60_000_000),"421":(95_000_000,23_000_000)},error="[411]")
        test(d,"opening-one-dong",totals={**EXPECTED,"421":(55_000_000,23_000_001)},error="[421]")
        test(d,"deadline-moves-one-day",inputs=[*EVIDENCE[:4],(*EVIDENCE[4][:4],"2027-01-01",*EVIDENCE[4][5:]),*EVIDENCE[5:]],
             totals={**EXPECTED,"132":(0,19_000_000),"212":(56_000_000,8_000_000)},
             trace=("132","212","411","421","212","212","411","421"))
        test(d,"missing-approved-delivery-date",inputs=[(*EVIDENCE[0][:4],None,*EVIDENCE[0][5:]),*EVIDENCE[1:]],error="Thiếu ô")
        test(d,"deposit-is-not-trade-advance",inputs=[(*EVIDENCE[0][:6],"SECURITY_DEPOSIT",EVIDENCE[0][7]),*EVIDENCE[1:]],error="Bản chất")
        test(d,"missing-opening-document",inputs=EVIDENCE[1:],error="Không khớp sổ")
        test(d,"wrong-other-account",account="131",error="Sai bộ sheet")
        test(d,"unsupported-cycle",meta={"ordinaryCycleMonths":15},error="Sai phạm vi")
        test(d,"both-sides-one-supplier-needs-review",ledger=[*LEDGER,(CLOSE,"A","CR",1,"DUP")],error="Trùng đối tượng")
