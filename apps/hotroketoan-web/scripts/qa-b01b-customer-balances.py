"""End-to-end synthetic Excel inputs, frozen arithmetic, independent output readback."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import sys
from openpyxl import Workbook, load_workbook

CLI = Path(__file__).with_name("check-b01b-customer-balances.py")
OPEN, CLOSE = "2024-12-31", "2025-12-31"
TEXT = {
    "131":"1. Phải thu ngắn hạn của khách hàng",
    "211":"1. Phải thu dài hạn của khách hàng",
    "412":"2. Người mua trả tiền trước ngắn hạn",
    "422":"2. Người mua trả tiền trước dài hạn",
}
# Independent by obligations, not by reading the report's values.
CONTRACTS = {
    OPEN: [
       ("D","OLD","S1",15_000_000,"2025-12-31"),
       ("D","FAR","D1",28_000_000,"2026-01-01"),
       ("C","PRE-A","S2",2_000_000,"2025-12-31"),
       ("C","PRE-B","D2",10_000_000,"2026-01-01"),
    ],
    CLOSE: [
       ("D","OLD","S1",8_000_000,"2025-12-31"),
       ("D","NEXT","D1",20_000_000,"2026-12-31"),
       ("D","FARTHER","D1",20_000_000,"2027-01-01"),
       ("C","PRE-C","S3",6_000_000,"2026-12-31"),
       ("C","PRE-D","D3",4_000_000,"2027-01-01"),
    ],
}
EXPECTED = {
    "131":(28_000_000,15_000_000), "211":(20_000_000,28_000_000),
    "412":(6_000_000,2_000_000),"422":(4_000_000,10_000_000),
}

def shell(ref):
    b=Workbook()
    w=b.active
    w.title="PhamVi"
    w.append(("key","value"))
    for k,v in {"entityRef":"DEMO","start":"2025-01-01","end":CLOSE,"currency":"VND",
                "form":"B01B-DNN-TT133","goingConcern":True,"cycleMonths":9,"scope":"RIENG",
                "ref":ref,"approved":True}.items():
        w.append((k,v))
    return b

def fixtures(tmp):
    ledger=shell("LEDGER-2025")
    l=ledger.create_sheet("SoDu")
    l.append(("at","side","id","customer","account","kind","outstanding"))
    t=ledger.create_sheet("TongSoDu")
    t.append(("at","grossDebit","grossCustomerAdvances","completeGrossDebit","completeGrossCustomerAdvances"))
    t.append((OPEN,43_000_000,12_000_000,True,True))
    t.append((CLOSE,48_000_000,10_000_000,True,True))
    terms=shell("TERMS-2025")
    c=terms.create_sheet("NghiaVu")
    c.append(("at","side","id","customer","evidenceRef","kind","due","effectiveAt","verifiedAt"))
    p=terms.create_sheet("KiemKy")
    p.append(("at","completeAsOfSnapshot"))
    for at, rows in CONTRACTS.items():
        p.append((at,True))
        for side,ident,party,value,due in rows:
            l.append((at,side,ident,party,"131","RECEIVABLE" if side=="D" else "CUSTOMER_ADVANCE",value))
            c.append((at,side,ident,party,"DOC-"+ident,
                      "RECEIVABLE" if side=="D" else "GOODS_OR_SERVICES_PENDING",due,at,at))
    report=shell("REPORT-2025")
    r=report.create_sheet("B01b-DNN")
    r.append(("Mẫu số B01b - DNN",))
    r.append(("2025-12-31 | VND",))
    r.append(("CHỈ TIÊU","Mã số","Thuyết minh","Số cuối năm","Số đầu năm"))
    for k,pair in EXPECTED.items():
        r.append((TEXT[k],int(k),"",*pair))
    return ledger, terms, report

def case(tmp, name, modify, must_fail=None):
    books = fixtures(tmp)
    files = [tmp/(name + n + ".xlsx") for n in ("-sổ","-nghĩa-vụ","-báo-cáo")]
    modify(books)
    for b,path in zip(books,files):
        b.save(path)
    before=[p.read_bytes() for p in files]
    out=tmp/(name+"-soát-xét.xlsx")
    proc=subprocess.run([sys.executable,str(CLI),*map(str,files),str(out)],capture_output=True,text=True)
    assert before==[p.read_bytes() for p in files],name
    if must_fail:
        assert proc.returncode==2 and must_fail in proc.stderr and not out.exists(),(name,proc.stderr)
        print("held",name,must_fail)
    else:
        assert proc.returncode==0,proc.stderr
        b=load_workbook(out,data_only=True)
        actual={r[0]:r[2:4] for r in b["SoatXet"].iter_rows(values_only=True) if r[0] in EXPECTED}
        assert actual==EXPECTED and all(type(n) is int for p in actual.values() for n in p)
        assert len({r[2] for r in list(b["DauVet"].values)[1:]})==3
        again=subprocess.run([sys.executable,str(CLI),*map(str,files),str(out)],capture_output=True,text=True)
        assert again.returncode==2 and "không ghi đè" in again.stderr
        print("reopened",name,actual)

def swap(books):
    r=books[2]["B01b-DNN"]
    r["D6"],r["D7"]=4_000_000,6_000_000
def missing(books):
    books[2]["B01b-DNN"]["D7"].value=None
def swapped_head(books):
    books[2]["B01b-DNN"]["D3"],books[2]["B01b-DNN"]["E3"]="Số đầu năm","Số cuối năm"
def percent(books):
    books[2]["B01b-DNN"]["D7"].number_format="0%"
def wrong_debit(books):
    r=books[2]["B01b-DNN"]
    r["D4"],r["D5"]=20_000_000,28_000_000
def formula(books):
    books[2]["B01b-DNN"]["D7"]="=2000000+2000000"
def late(books):
    books[1]["NghiaVu"]["H2"]="2025-01-01"

if __name__=="__main__":
    with TemporaryDirectory() as d:
        t=Path(d)
        case(t,"2025-correct",lambda books:None)
        for fn,token in ((swap,"412"),(missing,"D7"),(swapped_head,"thứ tự cột"),(percent,"Định dạng"),(wrong_debit,"131"),
                         (formula,"D7"),(late,"TERM")):
            case(t,fn.__name__,fn,token)
