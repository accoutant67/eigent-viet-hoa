"""Internal verification of two direct B03-DNN lines for TT133 FY2025.

Reads an independently approved cashbook and voucher index plus a static
review copy of the report figures. Does not classify automatically, change
a statutory template, or attest that a workbook can be filed.
"""
import argparse
from datetime import date
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import re
from zipfile import BadZipFile, ZipFile

from openpyxl import Workbook, load_workbook
from openpyxl.utils.exceptions import InvalidFileException

HEADER = {
    "SoTien": ("id", "date", "account", "direction", "grossVND"),
    "PhanLoai": ("id", "date", "account", "direction", "grossVND", "indicator", "voucherRef"),
    "ChiTieu": ("indicator", "currentVND"),
}
SCOPE = {
    "start": "2025-01-01", "end": "2025-12-31", "form": "B03-DNN-TT133-DIRECT",
    "currency": "VND", "scope": "RIENG", "approved": True, "coverageConfirmed": True,
}
KEY = re.compile(r"[A-Z0-9][A-Z0-9._/-]{0,79}", re.ASCII)
MAX = 999_999_999_999_999
INDICATORS = {"01": "IN", "02": "OUT"}


def identifier(value):
    if not isinstance(value, str) or not KEY.fullmatch(value):
        raise ValueError("Mã nguồn, phạm vi hoặc dòng không hợp lệ")
    return value


def table(sheet, header):
    if sheet.max_column != len(header) or sheet.max_row > 10001:
        raise ValueError("Sai kích thước sheet: " + sheet.title)
    rows = sheet.iter_rows()
    if tuple(c.value for c in next(rows)) != header:
        raise ValueError("Sai tiêu đề sheet: " + sheet.title)
    for row in rows:
        if any(c.data_type in ("f", "e") for c in row):
            raise ValueError("Cần giá trị tĩnh không lỗi: " + sheet.title)
        if any(c.value is not None for c in row):
            if any(c.value is None for c in row):
                raise ValueError("Thiếu ô: " + sheet.title)
            yield row


def money(cell, lower=1):
    if type(cell.value) is not int or cell.data_type != "n" or not lower <= cell.value <= MAX:
        raise ValueError("Cần số nguyên VND: " + cell.coordinate)
    if cell.number_format not in ("General", "0", "#,##0"):
        raise ValueError("Định dạng không phải số VND: " + cell.coordinate)
    return cell.value


def intake(path, table_name):
    if path.suffix.lower() != ".xlsx" or not path.is_file() or path.stat().st_size > 5_000_000:
        raise ValueError("Chỉ nhận XLSX tối đa 5 MB")
    raw = path.read_bytes()
    with ZipFile(BytesIO(raw)) as archive:
        parts = archive.infolist()
        if len(parts) > 160 or sum(p.file_size for p in parts) > 20_000_000:
            raise ValueError("Vượt giới hạn workbook")
    book = load_workbook(BytesIO(raw), data_only=False, keep_links=False)
    if set(book.sheetnames) != {"PhamVi", table_name}:
        raise ValueError("Sai bộ sheet: " + table_name)
    scope = {}
    for a, b in table(book["PhamVi"], ("key", "value")):
        if not isinstance(a.value, str) or a.value in scope:
            raise ValueError("Trùng hoặc sai trường phạm vi")
        scope[a.value] = b.value
    if set(scope) != set(SCOPE) | {"entity", "ref", "cashScope"} or any(
        type(scope[k]) is not type(v) or scope[k] != v for k, v in SCOPE.items()
    ):
        raise ValueError("Sai phạm vi B03 hoặc chưa xác nhận đủ nguồn")
    for k in ("entity", "ref", "cashScope"):
        identifier(scope[k])
    return scope, sha256(raw).hexdigest(), list(table(book[table_name], HEADER[table_name]))


def cash_detail(row):
    ref, at, account, direction = (c.value for c in row[:4])
    identifier(ref)
    identifier(account)
    if (not isinstance(at, str) or date.fromisoformat(at).isoformat() != at
        or not SCOPE["start"] <= at <= SCOPE["end"] or direction not in ("IN", "OUT")):
        raise ValueError("Sai kỳ hoặc chiều tiền: " + ref)
    return ref, (at, account, direction, money(row[4]))


def run(cashbook, vouchers, report, out):
    if out.suffix.lower() != ".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Cần tên XLSX mới, không ghi đè")
    sources = [intake(p, n) for p, n in zip((cashbook, vouchers, report), HEADER)]
    if any(s[0]["entity"] != sources[0][0]["entity"] or s[0]["cashScope"] != sources[0][0]["cashScope"] for s in sources):
        raise ValueError("Nguồn khác đơn vị hoặc phạm vi tiền")
    if len({s[0]["ref"] for s in sources}) != 3 or len({s[1] for s in sources}) != 3:
        raise ValueError("Cần ba nguồn có mã và nội dung riêng")
    actual, reviewed = {}, {}
    for row in sources[0][2]:
        ref, details = cash_detail(row)
        if ref in actual:
            raise ValueError("Trùng dòng sổ tiền: " + ref)
        actual[ref] = details
    totals = {k: 0 for k in INDICATORS}
    for row in sources[1][2]:
        ref, details = cash_detail(row)
        code, evidence = row[5].value, identifier(row[6].value)
        if ref in reviewed or actual.get(ref) != details:
            raise ValueError("Trùng hoặc lệch chứng từ với sổ tiền: " + ref)
        if code != "OTHER_CASH_REVIEWED" and (code not in INDICATORS or INDICATORS[code] != details[2]):
            raise ValueError("Sai mã hoặc chiều của chỉ tiêu: " + ref)
        reviewed[ref] = (code, evidence)
        if code in totals:
            totals[code] += details[3] if code == "01" else -details[3]
    if set(actual) != set(reviewed):
        raise ValueError("Thiếu phân loại có chứng từ cho dòng sổ tiền")
    submitted = {}
    for code_cell, amount_cell in sources[2][2]:
        code = code_cell.value
        if code not in totals or code in submitted:
            raise ValueError("Thiếu, trùng hoặc sai mã chỉ tiêu bản soát")
        submitted[code] = money(amount_cell, -MAX)
    if set(submitted) != set(totals):
        raise ValueError("Cần hai chỉ tiêu [01] và [02], ghi 0 rõ ràng nếu không phát sinh")
    for code, amount in totals.items():
        if abs(amount) > MAX or submitted[code] != amount:
            raise ValueError(f"B03 [{code}] bản soát {submitted[code]}, đối chứng {amount} VND")
    workbook = Workbook()
    result = workbook.active
    result.title = "SoatXet"
    result.append(("B03-DNN TT133 trực tiếp | 2025 | Soát xét nội bộ, không phải bản nộp",))
    result.append(("Mã chỉ tiêu", "Bản soát (VND)", "Đối chứng (VND)", "Chênh lệch (VND)"))
    for code in INDICATORS:
        result.append((code, submitted[code], totals[code], 0))
    evidence = workbook.create_sheet("DauVet")
    evidence.append(("Nguồn", "Mã", "SHA256"))
    for name, (scope, digest, _) in zip(HEADER, sources):
        evidence.append((name, scope["ref"], digest))
    detail = workbook.create_sheet("DoiChieuDong")
    detail.append(("Mã dòng", "Ngày", "Tài khoản tiền", "Chiều", "Thực thu/chi VND", "Mã chỉ tiêu", "Chứng từ"))
    for ref, row in actual.items():
        detail.append((ref, *row, *reviewed[ref]))
    buffer = BytesIO()
    workbook.save(buffer)
    with out.open("xb") as target:
        target.write(buffer.getbuffer())
    return totals


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    for key in ("cashbook", "vouchers", "report", "out"):
        cli.add_argument(key, type=Path)
    args = cli.parse_args()
    try:
        run(args.cashbook, args.vouchers, args.report, args.out)
    except (ValueError, OSError, BadZipFile, InvalidFileException) as e:
        cli.exit(2, f"Chưa đạt: {e}\n")
