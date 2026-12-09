"""Synthetic fixture and hand-calculated expected results, independent of the checker."""
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory

from openpyxl import Workbook, load_workbook

A, Z = "2024-12-31", "2025-12-31"
M = 1_000_000
ROWS = [(A,"0001","331",5*M,0,"L1"), (A,"1","331",8*M,0,"L2"),
        (A,"0002","331",0,12*M,"L3"), (A,"2","331",0,8*M,"L4"),
        (Z,"0001","331",8*M,0,"L5"), (Z,"1","331",8*M,0,"L6"),
        (Z,"0002","331",0,14*M,"L7"), (Z,"2","331",0,9*M,"L8")]
FLAGS = [(A,"0001",True,"R1"),(A,"1",False,"R2"),(A,"0002",True,"R3"),(A,"2",False,"R4"),
         (Z,"0001",True,"R5"),(Z,"1",False,"R6"),(Z,"0002",True,"R7"),(Z,"2",False,"R8")]
# 8+8 vs 5+8; 14+9 vs 12+8. For both snapshots the misleading net is liability 7m.
NOTE = {"V.3b": (16*M,13*M), "V.3b-RELATED": (8*M,5*M),
        "V.9a": (23*M,20*M), "V.9a-RELATED": (14*M,12*M)}
FORM = {"132": (16*M,13*M), "311": (23*M,20*M)}
HEAD = ("line","closing","opening")


def fixture(path, ref, *sheets):
    w = Workbook()
    w.active.title = "PhamVi"
    w.active.append(("key","value"))
    for item in dict(start="2025-01-01", end=Z, form="TT133-B09-DNN-V3B-V9A-B01A-331",
                     currency="VND", scope="RIENG", approved=True, coverageConfirmed=True,
                     goingConcern=True, supplierBalancesOnly=True, entity="SYNTH-SUPPLIER",
                     cashScope="SUPPLIER", ref=ref).items():
        w.active.append(item)
    for name,head,rows in sheets:
        ws = w.create_sheet(name)
        ws.append(head)
        for row in rows:
            ws.append(row)
    w.save(path)


def test(tmp, name, *, rows=ROWS, flags=FLAGS, note=NOTE, form=FORM, error=None):
    d = tmp / name
    d.mkdir()
    files = [d/f"{x}.xlsx" for x in ("ledger","related","draft","review")]
    fixture(files[0],"LEDGER",("So331",("snapshot","supplier","account","debitVND","creditVND","ledgerRef"),rows))
    fixture(files[1],"RELATIONS",("BenLienQuan",("snapshot","supplier","related","confirmationRef"),flags))
    fixture(files[2],"DRAFT",("B09",HEAD,[(k,*v) for k,v in note.items()]),
            ("B01a",HEAD,[(k,*v) for k,v in form.items()]))
    cmd = [executable,str(Path(__file__).with_name("check-b09-supplier-balances.py")),*map(str,files)]
    p = run(cmd,capture_output=True,text=True)
    if error:
        assert p.returncode == 2 and error in p.stderr and not files[3].exists(),p.stderr
    else:
        assert p.returncode == 0,p.stderr
        w = load_workbook(files[3],data_only=True)
        for sh, oracle in (("SoatB09",NOTE),("SoatB01a",FORM)):
            assert {k:(a,b) for k,a,b in list(w[sh].values)[1:]} == oracle
            assert all(c.data_type=="n" for row in w[sh].iter_rows(min_row=2) for c in row[1:])
        assert {x[1] for x in list(w["DauVet"].values)[1:]} == {"0001","1","0002","2"}
        assert w["Nguon"].max_row == 4 and w["DauVet"].max_row == 9
        assert run(cmd,capture_output=True).returncode == 2
        w.close()
    print("PASS",name)


if __name__ == "__main__":
    with TemporaryDirectory() as td:
        d=Path(td)
        test(d,"correct-two-period-gross-and-related")
        test(d,"netted-b01a",form={"132":(0,0),"311":(7*M,7*M)},error="[132]")
        test(d,"offset-by-one-still-same-net",form={"132":(16*M+1,13*M),"311":(23*M+1,20*M)},error="[132]")
        test(d,"related-split-with-correct-total",note={**NOTE,"V.9a-RELATED":(14*M+1,12*M)},error="[V.9a-RELATED]")
        test(d,"wrong-opening",note={**NOTE,"V.3b":(16*M,13*M-1)},error="[V.3b]")
        test(d,"missing-related-coverage",flags=FLAGS[:-1],error="Thiếu xác nhận")
        test(d,"duplicate-related-coverage",flags=FLAGS+[FLAGS[-1]],error="Trùng")
        test(d,"unconfirmed-related-flag",flags=FLAGS[:-1]+[(Z,"2","unknown","R8")],error="chưa xác nhận")
        test(d,"invalid-numeric-id",rows=ROWS[:-1]+[(Z,2,"331",0,9*M,"L8")],error="Mã nguồn")
        test(d,"both-sides-unresolved",rows=ROWS[:-1]+[(Z,"2","331",1,9*M+1,"L8")],error="cả hai vế")
        test(d,"no-opening",rows=ROWS[4:],error="Thiếu bảng dư")
