"""Review TT133 B09 V.3(c) and B01a [130, 134, 136] in an isolated FY2025 case."""
from argparse import ArgumentParser
from importlib import import_module
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile

from openpyxl import Workbook
from openpyxl.utils.exceptions import InvalidFileException

reader = import_module("check-b03-financing-cash")
base = reader.shared
PERIODS = ("2025-12-31", "2024-12-31")
GROUPS = {"1288": "LOAN", "141": "ADVANCE", "1386": "DEPOSIT", "1388": "OTHER"}
SCOPE = {**base.SCOPE, "form": "B09-DNN-TT133-OTHER-RECEIVABLES",
         "goingConcern": True, "isolatedReceivables": True}
H = {"SoChiTiet": ("snapshot", "id", "account", "nature", "debitVND", "evidence"),
     "DuPhong": ("snapshot", "id", "account", "creditVND", "evidence"),
     "B09": ("line", "closing", "opening"), "B01a": ("line", "closing", "opening")}


def compare_rows(rows, expected, sheet):
    declared = {}
    for key, closing, opening in rows:
        k = key.value
        if k not in expected or k in declared:
            raise ValueError(f"{sheet}: mã không hợp lệ hoặc trùng")
        declared[k] = tuple(base.money(c, -base.MAX) for c in (closing, opening))
    for key, value in expected.items():
        if declared.get(key) != value or any(abs(v) > base.MAX for v in value):
            raise ValueError(f"{sheet} [{key}]: khai {declared.get(key)}, đối chứng {value}")


def audit(ledger, provision, draft, out):
    if out.suffix.lower() != ".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Cần tệp XLSX đầu ra mới")
    data = [reader.read_source(p, n, headers=H, required=SCOPE) for p,n in
            ((ledger, ("SoChiTiet",)), (provision, ("DuPhong",)), (draft, ("B09", "B01a")))]
    for field in ("entity", "cashScope"):
        if len({x[0][field] for x in data}) != 1:
            raise ValueError("Sai đơn vị hoặc phạm vi")
    if len({x[0]["ref"] for x in data}) != 3:
        raise ValueError("Cần mã nguồn sổ và báo cáo riêng")
    items = {}
    gross = {k: [0, 0] for k in ("LOAN", "ADVANCE", "INTERNAL", "OTHER")}
    for s, ident, account, nature, amount, evidence in data[0][2]["SoChiTiet"]:
        day, ident = s.value, base.identifier(ident.value)
        if day not in PERIODS or (day, ident) in items:
            raise ValueError("Sai kỳ hoặc trùng khoản phải thu")
        if account.value not in GROUPS or GROUPS[account.value] != nature.value:
            raise ValueError("Sai tính chất hoặc TK ngoài phạm vi")
        v = base.money(amount)
        items[day, ident] = (v, account.value, base.identifier(evidence.value))
        line = "OTHER" if nature.value == "DEPOSIT" else nature.value
        gross[line][PERIODS.index(day)] += v
    if {day for day, _ in items} != set(PERIODS):
        raise ValueError("Thiếu số dư chi tiết một kỳ")
    allocations = {}
    reserve = [0, 0]
    for s, ident, account, amount, evidence in data[1][2]["DuPhong"]:
        key = (s.value, base.identifier(ident.value))
        if key not in items or key in allocations or account.value != "2293":
            raise ValueError("Dự phòng trùng, sai TK hoặc không có khoản phải thu")
        v = base.money(amount, 0)
        if v > items[key][0]:
            raise ValueError("Dự phòng vượt số dư gốc của chính khoản phải thu")
        reserve[PERIODS.index(key[0])] += v
        allocations[key] = (v, base.identifier(evidence.value))
    if set(allocations) != set(items):
        raise ValueError("Thiếu đối chứng dự phòng; ghi rõ 0 nếu đã kiểm không có")
    whole = tuple(sum(values) for values in zip(*gross.values()))
    note = {k: tuple(v) for k,v in gross.items()}
    note["TOTAL"] = whole
    form = {str(k): (0, 0) for k in (131, 132, 133, 135)}
    form.update({"130": tuple(a-b for a,b in zip(whole, reserve)),
                 "134": whole, "136": tuple(-v for v in reserve)})
    compare_rows(data[2][2]["B09"], note, "B09")
    compare_rows(data[2][2]["B01a"], form, "B01a")
    w = Workbook()
    w.active.title = "SoatB09"
    for sheet, result in ((w.active, note), (w.create_sheet("SoatB01a"), form)):
        sheet.append(("Chỉ soát xét, không phải mẫu nộp", *PERIODS))
        for k,v in sorted(result.items()):
            sheet.append((k,*v))
    sheet = w.create_sheet("DauVet")
    sheet.append(("Kỳ", "Mã", "TK", "Dư Nợ gốc", "Dự phòng 2293", "Tham chiếu sổ", "Tham chiếu dự phòng"))
    for (day,ident),(v,account,evidence) in sorted(items.items()):
        v2,e2 = allocations[day,ident]
        sheet.append((day,ident,account,v,v2,evidence,e2))
    sheet = w.create_sheet("Nguon")
    sheet.append(("Mã nguồn", "SHA-256"))
    for meta,sha,_ in data:
        sheet.append((meta["ref"],sha))
    buf = BytesIO()
    w.save(buf)
    with out.open("xb") as target:
        target.write(buf.getbuffer())


if __name__ == "__main__":
    p = ArgumentParser(description=__doc__)
    for name in ("ledger", "provision", "draft", "output"):
        p.add_argument(name,type=Path)
    try:
        a = p.parse_args()
        audit(a.ledger, a.provision, a.draft, a.output)
    except (ValueError, InvalidFileException, BadZipFile, OSError) as e:
        p.exit(2, f"Chưa đạt: {e}\n")
