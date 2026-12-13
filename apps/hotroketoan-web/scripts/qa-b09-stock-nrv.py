"""Three real XLSX fixtures containing only synthetic stock/valuation/report evidence."""
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory

from openpyxl import Workbook, load_workbook

CHECK=Path(__file__).with_name("check-b09-stock-nrv.py")
P,Q="2024-12-31","2025-12-31"
S={"start":"2025-01-01","end":Q,"form":"B09-DNN-TT133-STOCK","currency":"VND","scope":"RIENG",
   "approved":True,"coverageConfirmed":True,"goingConcern":True,"heldForOrdinarySaleOnly":True,
   "entity":"SYNTH-STOCK","cashScope":"INVENTORY"}
STOCK=[(P,"A","156",12,100_000,"S1"),(P,"B","156",8,200_000,"S2"),
       (Q,"A","156",10,100_000,"S3"),(Q,"B","156",20,200_000,"S4"),
       (Q,"C","157",2,300_000,"S5")]
VAL=[(P,"A",95_000,0,15_000,"V1"),(P,"B",250_000,5_000,15_000,"V2"),
     (Q,"A",170_000,10_000,20_000,"V3"),(Q,"B",175_000,10_000,15_000,"V4"),
     (Q,"C",270_000,0,20_000,"V5")]
NOTE={"151":(0,0),"152":(0,0),"153":(0,0),"154":(0,0),"155":(0,0),
      "156":(5_000_000,2_800_000),"157":(600_000,0),"TOTAL":(5_600_000,2_800_000)}
FORM={"140":(4_500_000,2_560_000),"141":(5_600_000,2_800_000),"142":(-1_100_000,-240_000)}


def source(path,ref,*tables,meta=None):
    wb=Workbook()
    wb.active.title="PhamVi"
    wb.active.append(("key","value"))
    for x in dict(S,ref=ref,**(meta or {})).items(): wb.active.append(x)
    for name,head,rows in tables:
        ws=wb.create_sheet(name)
        ws.append(head)
        for row in rows: ws.append(row)
    wb.save(path)
    wb.close()


def test(d,name,*,stock=STOCK,val=VAL,note=NOTE,form=FORM,error=None,meta=None):
    d=d/name
    d.mkdir()
    a,b,c,o=[d/f"{x}.xlsx" for x in ("stock","values","draft","review")]
    source(a,"STOCK",("TonKho",("snapshot","sku","ledgerAccount","units","costPerUnit","inventoryEvidence"),stock))
    source(b,"VALUATION",("DinhGia",("snapshot","sku","salePrice","completionCost","sellingCost","valuationEvidence"),val),meta=meta)
    source(c,"DRAFT",("B09",("line","closing","opening"),[(k,*v) for k,v in note.items()]),
           ("B01a",("line","closing","opening"),[(k,*v) for k,v in form.items()]))
    cmd=[executable,str(CHECK),*map(str,(a,b,c,o))]
    res=run(cmd,capture_output=True,text=True)
    if error:
        assert res.returncode==2 and error in res.stderr and not o.exists(),res.stderr
    else:
        assert res.returncode==0,res.stderr
        w=load_workbook(o)
        assert dict((row[0],tuple(row[1:])) for row in list(w["SoatB09"].values)[1:])==note
        assert dict((row[0],tuple(row[1:])) for row in list(w["SoatB01a"].values)[1:])==form
        assert [r[10] for r in list(w["DauVet"].values)[1:]]==[240_000,0,0,1_000_000,100_000]
        assert all(c.data_type=="n" for r in w["SoatB01a"].iter_rows(min_row=2) for c in r[1:])
        w.close()
        assert run(cmd,capture_output=True).returncode==2
    print("PASS",name)


if __name__=="__main__":
    with TemporaryDirectory() as t:
        d=Path(t)
        test(d,"two-period-per-sku")
        test(d,"netting-unrealized-gain-on-other-sku",
             form={**FORM,"140":(4_900_000,2_560_000),"142":(-700_000,-240_000)},error="[140]")
        test(d,"same-net-hides-misstated-gross",
             form={**FORM,"141":(6_000_000,2_800_000),"142":(-1_500_000,-240_000)},error="[141]")
        test(d,"same-stock-total-wrong-account",
             note={**NOTE,"156":(5_600_000,2_800_000),"157":(0,0)},error="[156]")
        test(d,"comparison-reserve-off-one",form={**FORM,"142":(-1_100_000,-240_001)},error="[142]")
        test(d,"valuation-missing",val=VAL[:-1],error="Thiếu định giá")
        test(d,"valuation-duplicate",val=[*VAL,VAL[-1]],error="Dòng định giá trùng")
        test(d,"true-zero-needs-record",note={k:v for k,v in NOTE.items() if k!="151"},error="[151]")
        test(d,"special-material-case-outside-scope",stock=[(*STOCK[0][:2],"152",*STOCK[0][3:]),*STOCK[1:]],error="ngoài phạm vi")
        test(d,"negative-realizable-value-outside-scope",val=[*VAL[:-1],(*VAL[-1][:2],10_000,*VAL[-1][3:])],error="thuần âm")
