"""Reconcile the six F01-DNN numeric columns with approved ledger totals.

Controlled TT133 FY2025 internal XLSX intake. Not an HTKK template or parser.
Uses gross balances only when supplied as approved ledger columns; does not
infer how detail should roll up or set statutory reporting policy.
"""
import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
from zipfile import BadZipFile, ZipFile

from openpyxl import Workbook, load_workbook
from openpyxl.utils.exceptions import InvalidFileException

MONEY_FIELDS = ("openingDebit", "openingCredit", "periodDebit", "periodCredit", "closingDebit", "closingCredit")
HEAD = ("account", "name", *MONEY_FIELDS)
META = {"start":"2025-01-01", "end":"2025-12-31", "currency":"VND", "regime":"TT133",
        "form":"F01-DNN", "scope":"RIENG", "approved":True, "complete":True, "level":"ONE-APPROVED-LEVEL"}
REF = re.compile(r"[A-Z0-9][A-Z0-9._/-]{0,79}", re.ASCII)
ACCOUNT = re.compile(r"[1-9][0-9]{2,7}", re.ASCII)
MAX = 999_999_999_999_999


def sheet_rows(sheet, header):
    if sheet.max_column != len(header) or sheet.max_row > 10002:
        raise ValueError("Sai kích thước bảng " + sheet.title)
    rows = sheet.iter_rows()
    if tuple(c.value for c in next(rows)) != header:
        raise ValueError("Sai tên hoặc thứ tự cột: " + sheet.title)
    for row in rows:
        if all(c.value is None for c in row):
            continue
        if any(c.value is None or c.data_type in ("f","e") for c in row):
            raise ValueError("Thiếu dữ liệu hoặc ô không phải giá trị tĩnh: " + row[0].coordinate)
        yield row


def amount(c):
    if type(c.value) is not int or c.data_type != "n" or not 0 <= c.value <= MAX or c.number_format not in ("General","0","#,##0"):
        raise ValueError("Cần số nguyên VND không âm, kể cả 0 đã xác nhận: " + c.coordinate)
    return c.value


def read(path, tab, needs_total):
    if path.suffix.lower() != ".xlsx" or not path.is_file() or path.stat().st_size > 5_000_000:
        raise ValueError("Cần XLSX tối đa 5 MB")
    raw = path.read_bytes()
    with ZipFile(BytesIO(raw)) as archive:
        parts = archive.infolist()
        if len(parts) > 160 or sum(p.file_size for p in parts) > 20_000_000:
            raise ValueError("Giới hạn workbook")
    book = load_workbook(BytesIO(raw), keep_links=False, data_only=False)
    if set(book.sheetnames) != {"PhamVi",tab}:
        raise ValueError("Sai sheet: " + tab)
    meta = {}
    for a,b in sheet_rows(book["PhamVi"], ("key","value")):
        if not isinstance(a.value,str) or a.value in meta:
            raise ValueError("Trùng hoặc sai mục phạm vi")
        meta[a.value] = b.value
    if set(meta) != set(META) | {"entity","ref","chartRef"} or any(
        type(meta[k]) is not type(v) or meta[k] != v for k,v in META.items()
    ) or any(not isinstance(meta[k],str) or not REF.fullmatch(meta[k]) for k in ("entity","ref","chartRef")):
        raise ValueError("Sai phạm vi, kỳ hoặc thiếu xác nhận bảng một cấp")
    rows, declared = {}, None
    for code, name, *money in sheet_rows(book[tab], HEAD):
        k, label = code.value, name.value
        if not isinstance(k,str) or not isinstance(label,str) or not label.strip() or len(label)>180 or label.startswith(("=","+","-","@")):
            raise ValueError("Số hiệu và tên tài khoản phải là văn bản tĩnh: " + code.coordinate)
        values = tuple(amount(c) for c in money)
        if k == "TOTAL" and label == "Tổng cộng" and needs_total and declared is None:
            declared = values
            continue
        if declared is not None or not ACCOUNT.fullmatch(k) or k in rows:
            raise ValueError("Sai mã, trùng tài khoản hoặc dòng xuất hiện sau tổng: " + k)
        opening_d,opening_c,movement_d,movement_c,end_d,end_c = values
        if opening_d - opening_c + movement_d - movement_c != end_d - end_c:
            raise ValueError("Không nối được đầu, phát sinh và cuối theo từng tài khoản: " + k)
        rows[k] = (label, values)
    if not rows or (needs_total and declared is None):
        raise ValueError("Thiếu tài khoản hoặc thiếu dòng tổng")
    for k in rows:
        if any(k[:n] in rows for n in range(3,len(k))):
            raise ValueError("Không trộn mã cha và chi tiết để tránh tính hai lần: " + k)
    totals = tuple(sum(x[1][i] for x in rows.values()) for i in range(len(MONEY_FIELDS)))
    if any(x>MAX for x in totals) or any(totals[i]!=totals[i+1] for i in (0,2,4)):
        raise ValueError("Tổng Nợ/Có không cân hoặc vượt độ chính xác Excel")
    if declared is not None and totals != declared:
        raise ValueError("Dòng tổng không khớp toàn bộ tài khoản")
    return meta, sha256(raw).hexdigest(), rows, totals


def review(ledger_path, draft_path, out):
    if out.suffix.lower() != ".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Cần tên mới cho Excel soát xét")
    ledger,draft = read(ledger_path,"SoDaKhoa",False),read(draft_path,"F01-SoatXet",True)
    if (ledger[0]["ref"] == draft[0]["ref"] or ledger[1] == draft[1]
        or any(ledger[0][k]!=draft[0][k] for k in ("entity","chartRef"))):
        raise ValueError("Cần hai nguồn khác nhau, cùng đơn vị và danh mục tài khoản")
    if set(ledger[2]) != set(draft[2]):
        raise ValueError("Danh sách tài khoản khác nhau")
    for k,(name,values) in ledger[2].items():
        other,draft_values = draft[2][k]
        if other != name:
            raise ValueError("Tên tài khoản khác sổ: " + k)
        for field,actual,expected in zip(MONEY_FIELDS,draft_values,values):
            if actual != expected:
                raise ValueError(f"Lệch tài khoản {k} / {field}: bản soát {actual}, sổ {expected}")
    wb = Workbook()
    s = wb.active
    s.title = "DaDoiChieu"
    s.append(("F01-DNN TT133 | 2025 | Nội bộ, không phải hồ sơ nộp",))
    s.append(HEAD)
    for k,(name,values) in sorted(ledger[2].items()):
        s.append((k,name,*values))
    s.append(("TOTAL","Tổng cộng",*ledger[3]))
    trace = wb.create_sheet("DauVet")
    trace.append(("Nguồn","Mã nguồn","SHA256"))
    for name, (meta,digest,*_) in zip(("Sổ đã khóa","Bản soát F01"),(ledger,draft)):
        trace.append((name,meta["ref"],digest))
    data = BytesIO()
    wb.save(data)
    with out.open("xb") as f:
        f.write(data.getbuffer())


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    for param in ("ledger","draft","output"):
        parser.add_argument(param,type=Path)
    args=parser.parse_args()
    try:
        review(args.ledger,args.draft,args.output)
    except (ValueError, OSError, BadZipFile, InvalidFileException) as exc:
        parser.exit(2, "Chưa đạt: " + str(exc) + "\n")
