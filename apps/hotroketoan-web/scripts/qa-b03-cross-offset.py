"""Three synthetic XLSX out-of-process controls, independent report figures."""
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory
from openpyxl import Workbook,load_workbook

CHECK=Path(__file__).with_name("check-b03-cross-offset.py")
META={"start":"2025-01-01","end":"2025-12-31","form":"B03-DNN-TT133-DIRECT","currency":"VND",
      "scope":"RIENG","approved":True,"coverageConfirmed":True,"approvedCrossOffsetOnly":True,
      "entity":"SYNTH-01","cashScope":"OFFSET-01"}
LEGS=[
    ("AR-789","P001","2024-12-10","TRADE_AR",90_000_000,"SALES-789"),
    ("AP-210","P001","2025-02-20","CAPEX_AP",85_000_000,"EQUIPMENT-210"),
]
SET=[("BB-2","P001","2025-03-14","AR-789","AP-210",60_000_000,"SIGNED-QA-2")]
EXPECTED={"01":60_000_000,"20":60_000_000,"21":-60_000_000,"30":-60_000_000,"40":0,"50":0}


def make(path,ref,sheet,header,rows):
    w=Workbook()
    w.active.title="PhamVi"
    w.active.append(("key","value"))
    for pair in dict(META,ref=ref).items():
        w.active.append(pair)
    ws=w.create_sheet(sheet)
    ws.append(header)
    for row in rows:
        ws.append(row)
    w.save(path)


def check(base,name,*,legs=LEGS,matched=SET,figures=EXPECTED,error=None):
    d=base/name
    d.mkdir()
    a,b,c,o=[d/(n+".xlsx") for n in ("ledger","evidence","report","result")]
    make(a,"LEDGER","ButToanDoiUng",("docRef","partnerId","bookedDate","type","availableVND","reviewProof"),legs)
    make(b,"SIGNED-AGREEMENT","BienBanBuTru",("offsetId","partnerId","effectiveDate","receivableRef","payableRef",
         "matchedVND","signedProof"),matched)
    make(c,"DRAFT-REPORT","ChiTieu",("indicator","currentVND"),figures.items())
    cmd=[executable,str(CHECK),*(str(x) for x in (a,b,c,o))]
    p=run(cmd,check=False,capture_output=True,text=True)
    if error:
        assert p.returncode==2 and not o.exists() and error in p.stderr,p.stderr
    else:
        assert p.returncode==0,p.stderr
        w=load_workbook(o)
        out={row[0].value:row[2].value for row in w["SoatXet"].iter_rows(min_row=3)}
        assert out==figures
        assert w["DauVetDong"]["F2"].data_type=="n" and w["DauVetDong"]["F2"].value==figures["01"]
        assert w["DauVetDong"]["G2"].value==figures["21"] and w["DauVetDong"]["H2"].value=="SIGNED-QA-2"
        assert len(list(w["Nguon"].values))==4
        w.close()
        before=o.read_bytes()
        assert run(cmd,capture_output=True).returncode==2 and o.read_bytes()==before
    print("PASS",name)


with TemporaryDirectory() as q:
    d=Path(q)
    check(d,"both-classes-show-60m")
    check(d,"all-zero-same-net",figures={k:0 for k in EXPECTED},error="B03 [01]")
    check(d,"wrong-class-keeps-zero-net",figures={**EXPECTED,"21":0,"30":0,"40":-60_000_000},error="B03 [21]")
    check(d,"wrong-party",legs=[LEGS[0],(LEGS[1][0],"P009",*LEGS[1][2:])],error="không cùng đối tượng")
    check(d,"swapped-legs",matched=[(*SET[0][:3],"AP-210","AR-789",*SET[0][5:])],error="thứ tự")
    check(d,"reused-leg",matched=SET+[("BB-3",*SET[0][1:])],error="dùng lại")
    check(d,"new-year",matched=[(*SET[0][:2],"2026-01-01",*SET[0][3:])],error="ngoài kỳ")
    check(d,"before-capex",matched=[(*SET[0][:2],"2025-02-19",*SET[0][3:])],error="trước ngày")
    check(d,"excess-1-dong",matched=[(*SET[0][:5],85_000_001,SET[0][6])],error="vượt số dư")
    check(d,"missing-confirmed-zero",figures={k:v for k,v in EXPECTED.items() if k!="50"},error="Thiếu chỉ tiêu")
    check(d,"amended-confirmed-value",matched=[(*SET[0][:5],65_000_000,SET[0][6])],
          figures={"01":65_000_000,"20":65_000_000,"21":-65_000_000,"30":-65_000_000,"40":0,"50":0})
