"""Independent full nominal reconciliation in genuine synthetic XLSX."""
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory

from openpyxl import Workbook, load_workbook

CHECK=Path(__file__).with_name("check-b09-ppe-rollforward.py")
CORE={"start":"2025-01-01","end":"2025-12-31","form":"B09-DNN-TT133-PPE",
      "currency":"VND","scope":"RIENG","approved":True,"coverageConfirmed":True,
      "goingConcern":True,"tangibleOnly":True,"entity":"SYNTH-PPE","cashScope":"PPE"}
OPEN=[("PRESS",240_000_000,60_000_000,"OPEN-1"),("FAN",60_000_000,15_000_000,"OPEN-2")]
MOV=[
    ("DEP-FAN","FAN","2025-03-31","DEPR",0,5_000_000),
    ("SALE-FAN","FAN","2025-04-10","DISPOSE",60_000_000,20_000_000),
    ("BUY-LIFT","LIFT","2025-06-30","BUY",90_000_000,0),
    ("DEP-LIFT","LIFT","2025-12-31","DEPR",0,9_000_000),
    ("DEP-PRESS","PRESS","2025-12-31","DEPR",0,24_000_000),
]
NOTE={"GROSS":(300_000_000,90_000_000,60_000_000,330_000_000),
      "ACCUM":(75_000_000,38_000_000,20_000_000,93_000_000),
      "NET":(225_000_000,52_000_000,40_000_000,237_000_000)}
B01={"150":(237_000_000,225_000_000),"151":(330_000_000,300_000_000),
     "152":(-93_000_000,-75_000_000)}


def write(path,ref,sheets,meta=None):
    w=Workbook()
    w.active.title="PhamVi"
    w.active.append(("key","value"))
    for kv in dict(CORE,ref=ref,**(meta or {})).items(): w.active.append(kv)
    for name,head,rows in sheets:
        ws=w.create_sheet(name)
        ws.append(head)
        for row in rows: ws.append(row)
    w.save(path)
    w.close()


def test(d,name,*,mov=MOV,note=NOTE,b01=B01,meta=None,error=None):
    target=d/name
    target.mkdir()
    a,b,c,o=[target/f"{key}.xlsx" for key in ("sổ","b09","b01a","soat-xet")]
    write(a,"LEDGER",[
        ("SoTaiSan",("asset","openingGross","openingAccum","openingRef"),OPEN),
        ("BienDong",("voucher","asset","date","type","grossVND","accumVND"),mov)])
    write(b,"DRAFT-B09",[("ThuyetMinh",("line","openingVND","increaseVND","decreaseVND","closingVND"),
          [(key,*v) for key,v in note.items()])],meta)
    write(c,"DRAFT-B01A",[("ChiTieu",("indicator","closingVND","openingVND"),[(key,*v) for key,v in b01.items()])])
    args=[executable,str(CHECK),*map(str,(a,b,c,o))]
    r=run(args,capture_output=True,text=True)
    if error:
        assert r.returncode==2 and error in r.stderr and not o.exists(),r.stderr
    else:
        assert r.returncode==0,r.stderr
        w=load_workbook(o)
        assert {row[0].value:tuple(cell.value for cell in row[1:]) for row in w["SoatB09"].iter_rows(min_row=3)}==note
        assert {row[0]:tuple(row[1:]) for row in list(w["SoatB01a"].values)[1:]}==b01
        assert all(c.data_type=="n" for row in w["SoatB09"].iter_rows(min_row=3) for c in row[1:])
        assert w["DauVet"]["B3"].value=="FAN" and w["DauVet"]["G3"].value==0
        w.close()
        old=o.read_bytes()
        assert run(args,capture_output=True).returncode==2 and old==o.read_bytes()
    print("PASS",name)


if __name__=="__main__":
    with TemporaryDirectory() as t:
        d=Path(t)
        test(d,"independent-rollforward")
        test(d,"same-net-overstates-both",b01={**B01,"151":(350_000_000,300_000_000),"152":(-113_000_000,-75_000_000)},error="B01a [151]")
        test(d,"same-closing-hides-depreciation",note={**NOTE,"ACCUM":(75_000_000,32_000_000,14_000_000,93_000_000)},error="B09 [ACCUM]")
        test(d,"wrong-opening-only-by-one",b01={**B01,"152":(-93_000_000,-75_000_001)},error="B01a [152]")
        test(d,"dispose-with-wrong-accum",mov=[MOV[0],(*MOV[1][:-1],18_000_000),*MOV[2:]],error="SALE-FAN")
        test(d,"duplicate-voucher",mov=[*MOV,MOV[0]],error="Trùng chứng từ")
        test(d,"missing-same-day-entry-order",mov=[*MOV,("NEW","LIFT","2025-12-31","DEPR",0,1)],error="thứ tự")
        test(d,"outside-fiscal-year",mov=[(*MOV[0][:2],"2026-03-31",*MOV[0][3:]),*MOV[1:]],error="ngoài kỳ")
        test(d,"different-entity",meta={"entity":"OTHER"},error="Sai đơn vị")
        test(d,"scope-includes-nontangible",meta={"tangibleOnly":False},error="Sai phạm vi")
