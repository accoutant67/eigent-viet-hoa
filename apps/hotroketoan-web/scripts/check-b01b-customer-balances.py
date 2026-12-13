"""Local review of four B01b lines, with three pinned native XLSX sources.

The controlled Excel intake is not an HTKK parser. It never edits the input or
declares the report statutory-ready.
"""
import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import unicodedata
from zipfile import BadZipFile, ZipFile

from openpyxl import Workbook, load_workbook

DATES = ("2024-12-31", "2025-12-31")
LABELS = {
    "131": "Phải thu ngắn hạn của khách hàng",
    "211": "Phải thu dài hạn của khách hàng",
    "412": "Người mua trả tiền trước ngắn hạn",
    "422": "Người mua trả tiền trước dài hạn",
}
CONTROL = ("entityRef", "start", "end", "currency", "form", "goingConcern", "cycleMonths",
           "scope", "ref", "approved")
LED = ("at", "side", "id", "customer", "account", "kind", "outstanding")
TERMS = ("at", "side", "id", "customer", "evidenceRef", "kind", "due", "effectiveAt", "verifiedAt")
TOTAL = ("at", "grossDebit", "grossCustomerAdvances", "completeGrossDebit", "completeGrossCustomerAdvances")
PERIOD = ("at", "completeAsOfSnapshot")
SHEETS = {"ledger": {"PhamVi", "SoDu", "TongSoDu"}, "terms": {"PhamVi", "NghiaVu", "KiemKy"},
          "report": {"PhamVi", "B01b-DNN"}}
NUMBER_FORMATS = {"General", "0", "#,##0"}


def cells(sheet, header):
    if sheet.max_row > 20002 or sheet.max_column != len(header):
        raise ValueError("Cấu trúc sheet không khớp: " + sheet.title)
    first, *rows = sheet.iter_rows()
    if tuple(c.value for c in first) != header or any(c.data_type == "f" for row in (first, *rows) for c in row):
        raise ValueError("Sai tiêu đề hoặc cần nguồn giá trị tĩnh: " + sheet.title)
    return [{k: c for k, c in zip(header, row)} for row in rows if any(c.value is not None for c in row)]


def cash(cell):
    if cell.data_type != "n" or type(cell.value) is not int or not 0 <= cell.value <= 999999999999999:
        raise ValueError("Cần số nguyên VND, kể cả số 0 nếu đã xác nhận: " + cell.coordinate)
    if cell.number_format not in NUMBER_FORMATS:
        raise ValueError("Định dạng số tiền không hợp lệ: " + cell.coordinate)
    return str(cell.value)


def profile(book):
    rows = cells(book["PhamVi"], ("key", "value"))
    keys = [row["key"].value for row in rows]
    if len(keys) != len(CONTROL) or set(keys) != set(CONTROL):
        raise ValueError("Thiếu hoặc trùng mục phạm vi")
    out = {row["key"].value: row["value"].value for row in rows}
    if out["scope"] != "RIENG" or out["approved"] is not True or out["goingConcern"] is not True:
        raise ValueError("Chỉ nhận báo cáo riêng có xác nhận hoạt động liên tục")
    return out


def intake(path, expected):
    if path.suffix.lower() != ".xlsx" or not path.is_file() or path.stat().st_size > 5_000_000:
        raise ValueError("Chỉ nhận .xlsx tối đa 5 MB")
    raw = path.read_bytes()
    with ZipFile(io.BytesIO(raw)) as archive:
        items = archive.infolist()
        if len(items)>150 or sum(x.file_size for x in items)>20_000_000:
            raise ValueError("Workbook vượt giới hạn đọc")
    book = load_workbook(io.BytesIO(raw), read_only=False, data_only=False, keep_links=False)
    if set(book.sheetnames) != SHEETS[expected]:
        raise ValueError("Workbook không đúng bộ sheet: " + expected)
    return book, profile(book), hashlib.sha256(raw).hexdigest()


def row_values(mapping):
    return {k: c.value for k, c in mapping.items()}


def two_days(rows):
    if len(rows) != 2 or set(row["at"].value for row in rows) != set(DATES):
        raise ValueError("Thiếu hoặc trùng kỳ đối chiếu")
    return {row["at"].value: row for row in rows}


def ledgers(book, meta):
    totals = two_days(cells(book["TongSoDu"], TOTAL))
    rows = {at: {"D": [], "C": []} for at in DATES}
    for values in cells(book["SoDu"], LED):
        r = row_values(values)
        if r["at"] not in rows or r["side"] not in ("D", "C"):
            raise ValueError("Dòng sổ nằm ngoài ngày chốt hoặc không rõ bên Nợ/Có")
        if r["account"] != "131" or r["kind"] != ("RECEIVABLE" if r["side"] == "D" else "CUSTOMER_ADVANCE"):
            raise ValueError("Nhầm tài khoản hoặc loại số dư")
        rows[r["at"]][r["side"]].append({**r, "balanceSide": r["side"], "outstanding": cash(values["outstanding"])})
    return tuple({**meta, "snapshots":[{"at":at, name:cash(totals[at][name]),
                        complete:totals[at][complete].value, "rows":rows[at][side]} for at in DATES]}
                 for name, complete, side in (("grossDebit","completeGrossDebit","D"),
                   ("grossCustomerAdvances","completeGrossCustomerAdvances","C")))


def obligations(book, meta):
    periods = two_days(cells(book["KiemKy"], PERIOD))
    rows = {at: {"D": [], "C": []} for at in DATES}
    for item in cells(book["NghiaVu"], TERMS):
        r = row_values(item)
        if r["at"] not in rows or r["side"] not in ("D", "C"):
            raise ValueError("Nghĩa vụ nằm ngoài ngày chốt hoặc thiếu bên Nợ/Có")
        if r["kind"] != ("RECEIVABLE" if r["side"] == "D" else "GOODS_OR_SERVICES_PENDING"):
            raise ValueError("Không xác định đúng loại nghĩa vụ")
        rows[r["at"]][r["side"]].append({**r, "verifiedEffective":r["effectiveAt"], "deliveryDue":r["due"]})
    if any(periods[at]["completeAsOfSnapshot"].value is not True for at in DATES):
        raise ValueError("Chưa kiểm đủ chi tiết nghĩa vụ")
    return tuple({**meta, "snapshots":[{"at":at, "completeAsOfSnapshot":True,"rows":rows[at][side]}
                  for at in DATES]} for side in ("D","C"))


def report(book, meta):
    # Controlled fixture/report reader. Does not infer layout from totals.
    s = book["B01b-DNN"]
    norm = lambda x: unicodedata.normalize("NFC", str(x or "")).strip()
    if (s.max_row > 300 or s.max_column != 5 or norm(s["A1"].value) != "Mẫu số B01b - DNN"
        or norm(s["A2"].value) != "2025-12-31 | VND"
        or tuple(c.value for c in s[3]) != ("CHỈ TIÊU", "Mã số", "Thuyết minh","Số cuối năm","Số đầu năm")):
        raise ValueError("Không đúng khung soát xét hoặc sai thứ tự cột B01b")
    vals = {at:{} for at in DATES}
    for a, code, _note, closing, opening in s.iter_rows(min_row=4):
        k = str(code.value or "")
        title = re.sub(r"^\d+\.\s*", "", norm(a.value))
        if k not in LABELS:
            if title in LABELS.values():
                raise ValueError("Mã chỉ tiêu không khớp: "+ title)
            continue
        if k in vals[DATES[0]] or title != LABELS[k] or code.data_type not in ("s", "n"):
            raise ValueError("Trùng hoặc sai nhãn mã " + k)
        vals[DATES[0]][k] = cash(opening)
        vals[DATES[1]][k] = cash(closing)
    if set(vals[DATES[0]]) != set(LABELS):
        raise ValueError("Thiếu chỉ tiêu")
    return {**meta, "snapshots":[{"at":at,"indicators":vals[at]} for at in DATES]}


NODE = """
const fs=require('node:fs');
const x=JSON.parse(fs.readFileSync(0,'utf8'));
const debit=require('./dist/tt133-b01b-ar-maturity-check').verify(x.debit);
const credit=require('./dist/tt133-b01b-customer-advance-check').verify(x.credit);
process.stdout.write(JSON.stringify({debit,credit},(k,v)=>typeof v==='bigint'?v.toString():v));
"""


def run(ledger_file, terms_file, report_file, out):
    if out.suffix.lower() != ".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Cần tên Excel kết quả mới, không ghi đè")
    specs = [intake(path, kind) for path, kind in zip((ledger_file, terms_file, report_file), SHEETS)]
    (lbs, lm, lh), (tbs, tm, th), (rbs, rm, rh) = specs
    if len({lh,th,rh}) != 3 or len({lm["ref"],tm["ref"],rm["ref"]}) != 3:
        raise ValueError("Cần ba nguồn khác nhau")
    expected = {k:rm[k] for k in CONTROL if k!="ref"}
    if any({k:m[k] for k in expected}!=expected for m in (lm,tm)):
        raise ValueError("Ba nguồn khác phạm vi, chế độ hoặc kỳ")
    d,c = ledgers(lbs,lm)
    dt,ct = obligations(tbs,tm)
    r = report(rbs,rm)
    package = {"debit":dict(profile=rm,ledger=d,terms=dt,report=r),
               "credit":dict(profile=rm,ledger=c,commitments=ct,report=r)}
    result = subprocess.run(["node","-e",NODE],input=json.dumps(package),text=True,capture_output=True,
                            check=True,timeout=15,cwd=Path(__file__).resolve().parents[1])
    proof = json.loads(result.stdout)
    for k,v in proof.items():
        if not v["ok"]:
            raise ValueError(k+" "+json.dumps(v["errors"],ensure_ascii=False))
    book = Workbook()
    ws = book.active; ws.title="SoatXet"
    ws.append(("Mã chỉ tiêu","Diễn giải","Số cuối năm","Số đầu năm"))
    for code,label in LABELS.items():
        amounts = proof["debit" if code in ("131","211") else "credit"]["amounts"]
        ws.append((code,label,int(amounts[DATES[1]][code]),int(amounts[DATES[0]][code])))
    ws.append(("Nội bộ","Chỉ so 4 chỉ tiêu; không phải báo cáo pháp định."))
    evidence = book.create_sheet("DauVet")
    evidence.append(("Loại nguồn","Mã nguồn","SHA256"))
    for k, (_, m, h) in zip(SHEETS, specs):
        evidence.append((k,m["ref"],h))
    with out.open("xb") as fout:
        book.save(fout)
    return proof


if __name__ == "__main__":
    arg=argparse.ArgumentParser(description=__doc__)
    for k in ("ledger","terms","report","out"):
        arg.add_argument(k,type=Path)
    prs=arg.parse_args()
    try:
        run(prs.ledger,prs.terms,prs.report,prs.out)
    except (ValueError, OSError, BadZipFile, subprocess.SubprocessError) as error:
        arg.exit(2,f"Chưa đạt: {error}\n")
