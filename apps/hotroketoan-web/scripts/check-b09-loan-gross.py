"""Synthetic TT133 TK3411 gross cash check; no statutory workbook export."""
from pathlib import Path
from openpyxl import Workbook, load_workbook
import tempfile

oracle_rows = (
    ("Nguon", "Khoan", "Mã chứng từ", "VND"),
    ("GIẢ LẬP 2025", "Dư gốc đầu", "BAL-01", 100_000_000),
    ("GIẢ LẬP 2025", "Giải ngân gốc", "DRAW-01", 40_000_000),
    ("GIẢ LẬP 2025", "Trả gốc", "PAY-01", 25_000_000),
    ("GIẢ LẬP 2025", "Tiền đầu", "CASH-01", 110_000_000),
)
valid = {
    "B01a": {"316 đầu": 100_000_000, "316 cuối": 115_000_000,
             "110 đầu": 110_000_000, "110 cuối": 125_000_000},
    "B09 V11": {"Đầu kỳ": 100_000_000, "Tăng": 40_000_000, "Giảm": 25_000_000, "Cuối kỳ": 115_000_000},
    "B03": {"33": 40_000_000, "34": -25_000_000, "40": 15_000_000,
            "50": 15_000_000, "60": 110_000_000, "61": 0, "70": 125_000_000},
}

def copy_case():
    return {k:dict(v) for k,v in valid.items()}

def write_case(path, tables, extra=None):
    wb=Workbook(); wb.remove(wb.active)
    for tab,values in tables.items():
        ws=wb.create_sheet(tab)
        ws.append(("Chỉ tiêu", "VND"))
        for k,v in values.items(): ws.append((k,v))
        if extra and tab==extra[0]: ws.append(extra[1:])
    wb.save(path)

def read_book(path):
    with path.open("rb") as f:
        wb=load_workbook(f,read_only=True,data_only=False)
        try: return {w.title:list(w.values) for w in wb}
        finally: wb.close()

def audit(evidence, candidate):
    rows=read_book(evidence)["Chứng từ"]
    if rows[0]!=oracle_rows[0] or len(rows)!=len(oracle_rows):
        return ["evidence"]
    amounts={}
    for (_,label,ref,value), (_,wanted_label,wanted_ref,_) in zip(rows[1:],oracle_rows[1:]):
        if (label,ref)!=(wanted_label,wanted_ref) or type(value) is not int or value<0: return ["evidence"]
        amounts[label]=value
    opened, draw, paid, cash=(amounts[key] for key in ("Dư gốc đầu","Giải ngân gốc","Trả gốc","Tiền đầu"))
    net=draw-paid
    if opened+net<0: return ["evidence"]
    expected={
        "B01a":dict(zip(valid["B01a"],(opened,opened+net,cash,cash+net))),
        "B09 V11":dict(zip(valid["B09 V11"],(opened,draw,paid,opened+net))),
        "B03":dict(zip(valid["B03"],(draw,-paid,net,net,cash,0,cash+net))),
    }
    out=read_book(candidate)
    if out.keys()!=expected.keys(): return ["sheets"]
    failed=[]
    for tab, wants in expected.items():
        values={}
        if out[tab][0]!=("Chỉ tiêu","VND"): return [tab+"/header"]
        for k,v in out[tab][1:]:
            if k in values or k not in wants: return [tab+"/labels"]
            values[k]=v
        failed.extend(tab+"/"+k for k,w in wants.items() if type(values.get(k)) is not int or values[k]!=w)
    return failed

def test(root):
    path=root/"source.xlsx"
    wb=Workbook(); ws=wb.active; ws.title="Chứng từ"
    for r in oracle_rows: ws.append(r)
    wb.save(path)
    cases=[("correct",copy_case(),[],None)]
    u=copy_case()
    u["B09 V11"].update({"Tăng":50_000_000,"Giảm":35_000_000})
    u["B03"].update({"33":50_000_000,"34":-35_000_000})
    cases.append(("balanced-wrong",u,["B09 V11/Tăng","B09 V11/Giảm","B03/33","B03/34"],None))
    u=copy_case(); u["B03"]["34"]=25_000_000
    cases.append(("wrong-sign",u,["B03/34"],None))
    u=copy_case(); del u["B03"]["61"]
    cases.append(("missing-zero-evidence",u,["B03/61"],None))
    u=copy_case(); u["B09 V11"]["Tăng"]="=40000000"
    cases.append(("formula-not-review-value",u,["B09 V11/Tăng"],None))
    cases.append(("duplicate-label",copy_case(),["B03/labels"],("B03","33",40_000_000)))
    for name, values, expected, extra in cases:
        file=root/(name+".xlsx"); write_case(file,values,extra)
        actual=audit(path,file)
        assert actual==expected, (name,expected,actual)
        print(name,actual or "PASS")
if __name__=="__main__":
    with tempfile.TemporaryDirectory() as d:
        test(Path(d))
