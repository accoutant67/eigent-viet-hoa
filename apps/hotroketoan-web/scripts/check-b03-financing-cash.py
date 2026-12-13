"""TT133 B03-DNN direct FY2025: reconcile ordinary loan cash and noncash conversion.

A narrow internal check, only for an isolated financing-only scenario with
VND borrowing, principal repayments and debt-to-equity conversion. No leases,
interest included in payment, FX, other financing or operating/investing cash.
"""
import argparse
from datetime import date
from hashlib import sha256
from importlib import import_module
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile, ZipFile

from openpyxl import Workbook, load_workbook
from openpyxl.utils.exceptions import InvalidFileException

shared = import_module("check-b03-trade-cash")
HEADERS = {
    "SoTien": shared.HEADER["SoTien"],
    "SoDuTien": ("openingVND", "closingVND"),
    "ChiTietVay": ("id", "date", "loan", "event", "principalVND", "bankId", "voucher"),
    "SoDuVay": ("loan", "openingVND", "closingVND"),
    "ChiTieu": shared.HEADER["ChiTieu"],
}
SECTIONS = (("SoTien", "SoDuTien"), ("ChiTietVay", "SoDuVay"), ("ChiTieu",))
CODES = ("20", "30", "31", "32", "33", "34", "35", "40", "50", "60", "61", "70")
MAX = shared.MAX


def read_source(path, names, *, headers=HEADERS, required=None):
    if path.suffix.lower() != ".xlsx" or not path.is_file() or path.stat().st_size > 5_000_000:
        raise ValueError("Chỉ nhận XLSX tối đa 5 MB")
    data = path.read_bytes()
    with ZipFile(BytesIO(data)) as z:
        entries = z.infolist()
        if len(entries) > 160 or sum(p.file_size for p in entries) > 20_000_000:
            raise ValueError("Vượt giới hạn workbook")
    wb = load_workbook(BytesIO(data), keep_links=False)
    try:
        if set(wb.sheetnames) != {"PhamVi", *names}:
            raise ValueError("Sai bộ sheet nguồn")
        meta = {}
        for key, value in shared.table(wb["PhamVi"], ("key", "value")):
            if not isinstance(key.value, str) or key.value in meta:
                raise ValueError("Sai hoặc trùng khóa phạm vi")
            meta[key.value] = value
        if required is None:
            required = {**shared.SCOPE, "financingOnly": True}
        extras = {"entity", "cashScope", "ref"}
        if set(meta) != set(required) | extras or any(
            type(meta[k].value) is not type(v) or meta[k].value != v for k, v in required.items()
        ):
            raise ValueError("Sai phạm vi hoặc chưa xác nhận đủ sổ tiền chỉ có luồng tài chính này")
        for key in extras:
            shared.identifier(meta[key].value)
        return {k: cell.value for k, cell in meta.items()}, sha256(data).hexdigest(), {
            n: list(shared.table(wb[n], headers[n])) for n in names
        }
    finally:
        wb.close()


def run(cashbook, debtbook, report, out):
    if out.suffix.lower() != ".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Cần tên XLSX mới, không ghi đè")
    sources = [read_source(p, n) for p, n in zip((cashbook, debtbook, report), SECTIONS)]
    for key in ("entity", "cashScope"):
        if len({s[0][key] for s in sources}) != 1:
            raise ValueError("Nguồn khác đơn vị hoặc phạm vi tiền")
    if len({s[0]["ref"] for s in sources}) != 3:
        raise ValueError("Cần ba nguồn có mã riêng")
    actual = {}
    for row in sources[0][2]["SoTien"]:
        ref, details = shared.cash_detail(row)
        if ref in actual:
            raise ValueError("Trùng mã dòng sổ tiền")
        actual[ref] = details
    cash_balances = sources[0][2]["SoDuTien"]
    if len(cash_balances) != 1:
        raise ValueError("Cần đúng một số dư tiền đầu và cuối kỳ đã đối chiếu")
    opening_cash, closing_cash = (shared.money(c, 0) for c in cash_balances[0])
    balance = {}
    for loan, opening, closing in sources[1][2]["SoDuVay"]:
        key = shared.identifier(loan.value)
        if key in balance:
            raise ValueError("Trùng mã khoản vay")
        balance[key] = [shared.money(opening, 0), shared.money(closing, 0)]
    if not balance:
        raise ValueError("Thiếu số dư vay")
    report_values = {}
    for code, amount in sources[2][2]["ChiTieu"]:
        if code.value not in CODES or code.value in report_values:
            raise ValueError("Mã chỉ tiêu lạ hoặc trùng")
        report_values[code.value] = shared.money(amount, -MAX)
    if set(report_values) != set(CODES):
        raise ValueError("Thiếu chỉ tiêu, phải ghi 0 rõ ràng")
    expected = dict.fromkeys(CODES, 0)
    movements = {loan: [opening, 0, 0, 0] for loan, (opening, _) in balance.items()}
    matched, seen, rows = set(), set(), []
    for ident, at, loan, event, amount, bank, voucher in sources[1][2]["ChiTietVay"]:
        key, loan_key = shared.identifier(ident.value), shared.identifier(loan.value)
        if key in seen or loan_key not in balance:
            raise ValueError("Trùng sự kiện hoặc thiếu khoản vay")
        seen.add(key)
        if (not isinstance(at.value, str) or date.fromisoformat(at.value).isoformat() != at.value
                or not shared.SCOPE["start"] <= at.value <= shared.SCOPE["end"]):
            raise ValueError("Sai kỳ của chứng từ vay")
        value, proof = shared.money(amount), shared.identifier(voucher.value)
        if event.value == "CONVERT_EQUITY":
            if bank.value != "NONCASH":
                raise ValueError("Chuyển nợ thành vốn không phải dòng tiền")
            movements[loan_key][3] -= value
            code = "NONCASH"
        elif event.value in ("DRAW", "REPAY_PRINCIPAL"):
            bank_key = shared.identifier(bank.value)
            direction, code, sign, col = ("IN", "33", 1, 1) if event.value == "DRAW" else ("OUT", "34", -1, 2)
            entry = actual.get(bank_key)
            if bank_key in matched or entry is None or (entry[0], entry[2], entry[3]) != (at.value, direction, value):
                raise ValueError("Thiếu, dùng lại hoặc sai ngày/chiều/số tiền so với sổ tiền")
            matched.add(bank_key)
            movements[loan_key][col] += sign * value
            expected[code] += sign * value
        else:
            raise ValueError("Sự kiện ngoài phạm vi kiểm")
        rows.append((key, at.value, loan_key, event.value, value, bank.value, proof, code))
    if not rows or matched != set(actual):
        raise ValueError("Thiếu kiểm chứng cho toàn bộ sổ tiền")
    for loan_key, values in movements.items():
        if any(abs(n) > MAX for n in values) or sum(values) != balance[loan_key][1]:
            raise ValueError("Số dư vay cuối kỳ không khớp: " + loan_key)
    expected["40"] = expected["33"] + expected["34"]
    expected["50"] = expected["40"]
    expected["60"] = opening_cash
    expected["70"] = expected["60"] + expected["50"]
    if expected["70"] != closing_cash:
        raise ValueError("Sổ tiền không khớp số dư cuối kỳ")
    for code in CODES:
        if abs(expected[code]) > MAX or (code == "70" and expected[code] < 0) or report_values[code] != expected[code]:
            raise ValueError(f"B03 [{code}] bản soát {report_values[code]}, đối chứng {expected[code]} VND")
    wb = Workbook()
    ws = wb.active
    ws.title = "SoatXet"
    ws.append(("B03-DNN TT133 trực tiếp FY2025 | Soát xét nội bộ, không phải bản nộp",))
    ws.append(("Chỉ tiêu", "Bản soát VND", "Đối chứng VND", "Phạm vi"))
    for code in CODES:
        ws.append((code, report_values[code], expected[code], "Đối chiếu đạt"))
    ws = wb.create_sheet("SoDuVay")
    ws.append(("Khoản vay", "Đầu kỳ", "Tiền vay", "Trả gốc", "Đổi nợ thành vốn", "Cuối kỳ"))
    for loan, vals in movements.items():
        ws.append((loan, *vals, balance[loan][1]))
    ws = wb.create_sheet("DoiChieuDong")
    ws.append((*HEADERS["ChiTietVay"], "indicator"))
    for row in rows:
        ws.append(row)
    ws = wb.create_sheet("DauVet")
    ws.append(("Nguồn", "Mã", "SHA256"))
    for names, (meta, digest, _) in zip(SECTIONS, sources):
        ws.append(("/".join(names), meta["ref"], digest))
    data = BytesIO()
    wb.save(data)
    with out.open("xb") as target:
        target.write(data.getbuffer())
    return expected


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    for arg in ("cashbook", "debtbook", "report", "out"):
        cli.add_argument(arg, type=Path)
    try:
        args = cli.parse_args()
        run(args.cashbook, args.debtbook, args.report, args.out)
    except (ValueError, OSError, BadZipFile, InvalidFileException) as err:
        cli.exit(2, f"Chưa đạt: {err}\n")
