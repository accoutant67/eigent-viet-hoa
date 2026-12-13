"""Exercise the CIP review CLI with native XLSX and fixed independent totals."""
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory

from openpyxl import Workbook, load_workbook

M=1_000_000
L=[("A","2411",20*M,10*M,30*M,0,"L1"),
   ("B","2412",80*M,70*M,50*M,100*M,"L2"),
   ("C","2413",0,12*M,0,12*M,"L3")]
A=[("A","COMPLETE",30*M,"P1"),("B","PARTIAL",50*M,"P2"),("C","RETAINED",0,"P3")]
B09={"2411":(0,20*M),"2412":(100*M,80*M),"2413":(12*M,0),"TOTAL":(112*M,100*M)}
FORM={"170":(112*M,100*M)}
H=("line","closing","opening")


def make(path,ref,*sheets):
    wb=Workbook()
    wb.active.title="PhamVi"
    wb.active.append(("key","value"))
    for v in dict(start="2025-01-01",end="2025-12-31",currency="VND",scope="RIENG",entity="SYNTH-CIP",
                  cashScope="CIP",approved=True,coverageConfirmed=True,goingConcern=True,simple241=True,
                  ref=ref,form="B09-DNN-TT133-CIP").items():
        wb.active.append(v)
    for name,header,rows in sheets:
        sheet=wb.create_sheet(name)
        sheet.append(header)
        for row in rows:
            sheet.append(row)
    wb.save(path)


def test(d,name,*,ledger=L,approval=A,b09=B09,form=FORM,err=None):
    d/=name
    d.mkdir()
    s,a,b,o=(d/f"{name}.xlsx" for name in ("ledger","handover","report","review"))
    make(s,"LEDGER",("So241",("project","account","opening","additions","transferred","closing","ledgerRef"),ledger))
    make(a,"HANDOVER",("BanGiao",("project","phase","approvedTransfer","evidenceRef"),approval))
    make(b,"REPORT",("B09",H,[(k,*v) for k,v in b09.items()]),("B01a",H,[(k,*v) for k,v in form.items()]))
    cmd=[executable,str(Path(__file__).with_name("check-b09-cip.py")),*map(str,(s,a,b,o))]
    r=run(cmd,capture_output=True,text=True)
    if err:
        assert r.returncode==2 and err in r.stderr and not o.exists(), r.stderr
    else:
        assert r.returncode==0,r.stderr
        w=load_workbook(o)
        for sh,mapping in (("SoatB09",b09),("SoatB01a",form)):
            assert {k:(c,p) for k,c,p in list(w[sh].values)[1:]}==mapping
            assert all(c.data_type=="n" for row in w[sh].iter_rows(min_row=2) for c in row[1:])
        assert w["DauVet"].max_row==4
        w.close()
        assert run(cmd,capture_output=True).returncode==2
    print("PASS",name)


if __name__=="__main__":
    with TemporaryDirectory() as t:
        d=Path(t)
        test(d,"valid-two-cutoffs")
        test(d,"mislabeled-160",form={"160":FORM["170"]},err="160")
        test(d,"same-total-wrong-bucket",b09={**B09,"2411":(12*M,20*M),"2413":(0,0)},err="[2411]")
        test(d,"same-total-wrong-project-transfer",ledger=[("A","2411",20*M,10*M,25*M,5*M,"L1"),
             ("B","2412",80*M,70*M,55*M,95*M,"L2"),L[2]],err="Bàn giao không khớp")
        test(d,"off-one-opening",form={"170":(112*M,100*M+1)},err="[170]")
        test(d,"no-implied-status",approval=A[:-1],err="thiếu đối chứng")
        test(d,"duplicate-approval",approval=[*A,A[1]],err="Trùng")
        test(d,"wrong-account",ledger=[*L[:2],("C","242",0,12*M,0,12*M,"L3")],err="ngoài phạm vi")
        test(d,"does-not-reconcile",ledger=[*L[:2],("C","2413",0,12*M,0,11*M,"L3")],err="không nối")
        test(d,"completed-with-balance",approval=[A[0],("B","COMPLETE",50*M,"P2"),A[2]],err="không khớp")
