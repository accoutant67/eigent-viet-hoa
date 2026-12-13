"""Native XLSX pass/fail proof using independently fixed amounts and classifications."""
from tempfile import TemporaryDirectory
from pathlib import Path
import subprocess
import sys
from openpyxl import Workbook, load_workbook

SCRIPT=Path(__file__).with_name("check-b03-direct-lender.py")
SCOPE=dict(start="2025-01-01",end="2025-12-31",form="B03-DNN-TT133-DIRECT",currency="VND",
           scope="RIENG",approved=True,coverageConfirmed=True,directOnly=True,entity="SYNTH-A",cashScope="CASH-SYNTH")
TRADE=("G01","2025-06-12","SUP-01",70_000_000)
CAPEX=("G02","2025-06-12","CONTRACTOR-01",50_000_000)
DIS=[(*TRADE,"LENDER-07"),(*CAPEX,"LENDER-08")]
SETTLE=[(*CAPEX,"CAPEX","CAPITALIZE-09"),(*TRADE,"TRADE","PURCHASE-01")]
ORACLE={"02":-70_000_000,"20":-70_000_000,"21":-50_000_000,"30":-50_000_000,
        "33":120_000_000,"40":120_000_000,"50":0}


def write(path,name,header,rows):
    w=Workbook(); ws=w.active; ws.title="PhamVi"; ws.append(("key","value"))
    for item in dict(SCOPE,ref=name.upper()).items():
        ws.append(item)
    ws=w.create_sheet(name);ws.append(header)
    for row in rows:
        ws.append(row)
    w.save(path)


def test(root,name,error=None,lender=DIS,proof=SETTLE,report=ORACLE):
    place=root/name;place.mkdir()
    paths=[place/(name+".xlsx") for name in ("lender","proof","report","result")]
    write(paths[0],"GiaiNgan",("paymentId","date","supplier","amountVND","instruction"),lender)
    write(paths[1],"TatToan",("paymentId","date","supplier","amountVND","purpose","voucher"),proof)
    write(paths[2],"ChiTieu",("indicator","currentVND"),report.items())
    c=subprocess.run([sys.executable,str(SCRIPT),*(str(x) for x in paths)],capture_output=True,text=True)
    if error:
        assert c.returncode==2 and error in c.stderr and not paths[-1].exists(),c.stderr
    else:
        assert c.returncode==0,c.stderr
        w=load_workbook(paths[-1],data_only=True)
        assert {a.value:d.value for a,b,d,f in w["SoatXet"].iter_rows(min_row=3)}==report
        assert all(row[2].data_type=="n" for row in w["SoatXet"].iter_rows(min_row=3))
        assert w["ChiTiet"].max_row==len(proof)+1
        w.close()
    print("PASS",name)


with TemporaryDirectory() as d:
    p=Path(d)
    test(p,"gross")
    test(p,"all_zero_even_when_agrees_with_bank_net","[02]",report=dict.fromkeys(ORACLE,0))
    test(p,"swap_operating_investing_same_net","[02]",report={**ORACLE,"02":-50_000_000,
         "20":-50_000_000,"21":-70_000_000,"30":-70_000_000})
    test(p,"missing_trade_evidence","Chưa đủ chứng từ",proof=SETTLE[:1])
    test(p,"duplicate","Trùng",proof=SETTLE+[SETTLE[0]])
    test(p,"unknown_purpose","bản chất",proof=[(*CAPEX,"UNKNOWN","CAPITALIZE-09"),SETTLE[1]])
    test(p,"same_amount_wrong_recipient","lệch",proof=[(CAPEX[0],CAPEX[1],"OTHER-01",CAPEX[3],*SETTLE[0][4:]),SETTLE[1]])
    test(p,"wrong_period","sai kỳ",lender=[(TRADE[0],"2026-01-01",*DIS[0][2:]),DIS[1]])
    test(p,"missing_zero","Thiếu chỉ tiêu",report={k:v for k,v in ORACLE.items() if k!="50"})
    small=(*TRADE[:3],60_000_000)
    test(p,"new_trade_amount",lender=[(*small,DIS[0][-1]),DIS[1]],proof=[SETTLE[0],(*small,*SETTLE[1][4:])],
         report={**ORACLE,"02":-60_000_000,"20":-60_000_000,"33":110_000_000,"40":110_000_000})
