"""Synthetic XLSX fixtures with manually calculated B09/B01a comparison totals."""
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory

from openpyxl import load_workbook

P,Q = "2024-12-31","2025-12-31"
LEDGER = [(P,"L","1288","LOAN",24_000_000,"P1"), (P,"T","141","ADVANCE",7_000_000,"P2"),
          (P,"D","1386","DEPOSIT",4_000_000,"P3"),
          (Q,"L","1288","LOAN",30_000_000,"P4"), (Q,"T","141","ADVANCE",9_000_000,"P5"),
          (Q,"D","1386","DEPOSIT",5_000_000,"P6"), (Q,"O","1388","OTHER",3_000_000,"P7")]
RESERVE = [(P,"L","2293",2_000_000,"R1"),(P,"T","2293",0,"R2"),(P,"D","2293",0,"R3"),
           (Q,"L","2293",5_000_000,"R4"),(Q,"T","2293",0,"R5"),(Q,"D","2293",0,"R6"),
           (Q,"O","2293",1_000_000,"R7")]
NOTE = {"LOAN":(30_000_000,24_000_000),"ADVANCE":(9_000_000,7_000_000),"INTERNAL":(0,0),
        "OTHER":(8_000_000,4_000_000),"TOTAL":(47_000_000,35_000_000)}
FORM = {"130":(41_000_000,33_000_000),"131":(0,0),"132":(0,0),"133":(0,0),
        "134":(47_000_000,35_000_000),"135":(0,0),"136":(-6_000_000,-2_000_000)}
H = ("line","closing","opening")
META = dict(form="B09-DNN-TT133-OTHER-RECEIVABLES", isolatedReceivables=True)


def fixture(path, ref, *tables):
    from openpyxl import Workbook
    w = Workbook()
    w.active.title = "PhamVi"
    w.active.append(("key","value"))
    for item in dict(start="2025-01-01",end=Q,currency="VND",scope="RIENG",approved=True,
                     coverageConfirmed=True,goingConcern=True,entity="SYNTH-AR",cashScope="AR",
                     ref=ref,**META).items():
        w.active.append(item)
    for name,head,rows in tables:
        sh = w.create_sheet(name)
        sh.append(head)
        for row in rows: sh.append(row)
    w.save(path)


def test(folder, name, *, ledger=LEDGER, reserve=RESERVE, note=NOTE, form=FORM, err=None):
    folder /= name
    folder.mkdir()
    a,b,c,o = (folder/f"{x}.xlsx" for x in ("ledger","provision","draft","review"))
    fixture(a,"LEDGER",("SoChiTiet",("snapshot","id","account","nature","debitVND","evidence"),ledger))
    fixture(b,"RESERVE",("DuPhong",("snapshot","id","account","creditVND","evidence"),reserve))
    fixture(c,"DRAFT",("B09",H,[(k,*v) for k,v in note.items()]),
            ("B01a",H,[(k,*v) for k,v in form.items()]))
    cmd = [executable,str(Path(__file__).with_name("check-b09-other-receivables.py")),*map(str,(a,b,c,o))]
    execute = run(cmd,capture_output=True,text=True)
    if err:
        assert execute.returncode==2 and err in execute.stderr and not o.exists(),execute.stderr
    else:
        assert execute.returncode==0,execute.stderr
        w=load_workbook(o)
        for sheet,expect in (("SoatB09",note),("SoatB01a",form)):
            assert {k:(end,start) for k,end,start in list(w[sheet].values)[1:]}==expect
            assert all(c.data_type=="n" for row in w[sheet].iter_rows(min_row=2) for c in row[1:])
        assert w["DauVet"].max_row==8 and w["Nguon"].max_row==4
        assert run(cmd,capture_output=True).returncode==2
        w.close()
    print("PASS",name)


if __name__=="__main__":
    with TemporaryDirectory() as tmp:
        d=Path(tmp)
        test(d,"independent-two-cutoffs")
        test(d,"correct-net-but-false-gross",form={**FORM,"134":(46_000_000,35_000_000),
            "136":(-5_000_000,-2_000_000)},err="[134]")
        test(d,"correct-total-wrong-disclosure",note={**NOTE,"ADVANCE":(8_000_000,7_000_000),
            "OTHER":(9_000_000,4_000_000)},err="[ADVANCE]")
        test(d,"wrong-reserve-sign",form={**FORM,"136":(6_000_000,-2_000_000)},err="[136]")
        test(d,"opening-off-by-one",form={**FORM,"130":(41_000_000,32_999_999)},err="[130]")
        test(d,"no-implicit-zero",reserve=RESERVE[:1]+RESERVE[2:],err="Thiếu đối chứng")
        test(d,"duplicate-reserve",reserve=RESERVE+[RESERVE[-1]],err="Dự phòng trùng")
        test(d,"foreign-reserve",reserve=RESERVE+[(Q,"NO","2293",1,"R8")],err="không có khoản")
        test(d,"reserve-over-principal",reserve=RESERVE[:-1]+[(Q,"O","2293",3_000_001,"R7")],err="vượt số dư")
        test(d,"not-loan-by-code-alone",ledger=LEDGER[:-1]+[(Q,"O","1288","OTHER",3_000_000,"P7")],
            err="Sai tính chất")
