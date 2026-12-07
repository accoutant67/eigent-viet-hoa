"""B03-DNN TT133 FY2025 internal control, only fully repaid reviewed rapid loans.

Does not infer turnover from repayment speed, classify incomplete loans,
choose presentation of nonzero net loans, or modify a statutory workbook.
"""
from argparse import ArgumentParser
from calendar import monthrange
from datetime import date
from importlib import import_module
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile, ZipFile

from openpyxl import Workbook
from openpyxl.utils.exceptions import InvalidFileException

# Reuse the bounded static XLSX reader, not the ordinary-loan classification.
source = import_module("check-b03-financing-cash")
common = source.shared
SCOPE = {**common.SCOPE, "reviewedLoanPresentationOnly": True}
CODES = ("20", "30", "31", "32", "33", "34", "35", "40", "50", "60", "61", "70")
LOAN_HEADER = ("loan", "contractDate", "maturity", "rapidReviewed", "method", "evidence",
               "drawBankId", "repayBankId")


def day(value):
    if not isinstance(value, str):
        raise ValueError("Ngày cần là ISO YYYY-MM-DD")
    d = date.fromisoformat(value)
    if d.isoformat() != value:
        raise ValueError("Ngày cần là ISO YYYY-MM-DD")
    return d


def three_months_after(d):
    y, m = divmod(d.year * 12 + (d.month - 1) + 3, 12)
    return date(y, m + 1, min(d.day, monthrange(y, m + 1)[1]))


def check(cashbook, loanbook, report, out):
    if out.suffix.lower() != ".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Chọn tên XLSX mới")
    tables = (
        {"SoTien": common.HEADER["SoTien"], "SoDuTien": ("openingVND", "closingVND")},
        {"HopDong": LOAN_HEADER}, {"ChiTieu": common.HEADER["ChiTieu"]},
    )
    parts = [source.read_source(p, tuple(t), headers=t, required=SCOPE)
             for p, t in zip((cashbook, loanbook, report), tables)]
    for k in ("entity", "cashScope"):
        if len({p[0][k] for p in parts}) != 1:
            raise ValueError("Khác đơn vị hoặc phạm vi")
    if len({p[0]["ref"] for p in parts}) != 3 or len({p[1] for p in parts}) != 3:
        raise ValueError("Cần ba nguồn riêng")
    bank = {}
    for row in parts[0][2]["SoTien"]:
        key, view = common.cash_detail(row)
        if key in bank:
            raise ValueError("Trùng mã sao kê")
        bank[key] = view
    balances = parts[0][2]["SoDuTien"]
    if len(balances) != 1:
        raise ValueError("Cần đúng một cặp số dư tiền")
    begin, end = (common.money(c, 0) for c in balances[0])
    expected = dict.fromkeys(CODES, 0)
    used, loans, detail = set(), set(), []
    for row in parts[1][2]["HopDong"]:
        loan, agreed, maturity, rapid, method, proof, draw, repay = (c.value for c in row)
        loan, proof = common.identifier(loan), common.identifier(proof)
        draw, repay = common.identifier(draw), common.identifier(repay)
        agreed, maturity = day(agreed), day(maturity)
        if not day(SCOPE["start"]) <= agreed <= maturity <= day(SCOPE["end"]):
            raise ValueError("Chỉ kiểm hợp đồng bắt đầu và đáo hạn trong kỳ")
        if loan in loans or type(rapid) is not bool or method not in ("NET", "GROSS"):
            raise ValueError("Trùng hợp đồng hoặc thiếu kết luận đã duyệt")
        eligible = rapid and maturity <= three_months_after(agreed)
        if (method == "NET") != eligible:
            raise ValueError("Kết luận thuần không khớp vòng quay và kỳ hạn hợp đồng: " + loan)
        if draw in used or repay in used or draw == repay or draw not in bank or repay not in bank:
            raise ValueError("Thiếu hoặc dùng lại dòng sao kê")
        debit, credit = bank[draw], bank[repay]
        if (debit[2], credit[2]) != ("IN", "OUT") or not agreed <= day(debit[0]) <= day(credit[0]) <= maturity:
            raise ValueError("Sai chiều hoặc thời điểm dòng gốc")
        if method == "NET" and debit[3] != credit[3]:
            raise ValueError("Phần thuần khác 0 ngoài phạm vi; cần đối chiếu riêng")
        # Even when shown net, retain the actual, unique debit/credit evidence.
        used.update((draw, repay))
        loans.add(loan)
        if method == "GROSS":
            expected["33"] += debit[3]
            expected["34"] -= credit[3]
        detail.append((loan, agreed.isoformat(), maturity.isoformat(), rapid, method, proof, draw, repay, debit[3], -credit[3]))
    if not detail or used != set(bank):
        raise ValueError("Còn dòng ngân hàng chưa có chứng từ gốc")
    expected["40"] = expected["50"] = expected["33"] + expected["34"]
    expected["60"], expected["70"] = begin, end
    delta = sum(v[3] if v[2] == "IN" else -v[3] for v in bank.values())
    if begin + delta != end or delta != expected["50"]:
        raise ValueError("Biến động và số dư tiền không khớp")
    actual = {}
    for code, value in parts[2][2]["ChiTieu"]:
        if code.value not in CODES or code.value in actual:
            raise ValueError("Mã chỉ tiêu ngoài phạm vi hoặc trùng")
        actual[code.value] = common.money(value, -common.MAX)
    if set(actual) != set(CODES):
        raise ValueError("Thiếu chỉ tiêu; cần số 0 được ghi rõ")
    for code in CODES:
        if abs(expected[code]) > common.MAX or expected[code] != actual[code]:
            raise ValueError(f"B03 [{code}] khai {actual[code]}, đối chứng {expected[code]} VND")
    book = Workbook()
    ws = book.active
    ws.title = "SoatXet"
    ws.append(("B03-DNN TT133 trực tiếp 2025 | Soát xét nội bộ, không phải mẫu nộp",))
    ws.append(("Mã B03", "Bản đối chiếu VND", "Đối chứng VND"))
    for code in CODES:
        ws.append((code, actual[code], expected[code]))
    ws = book.create_sheet("DauVetDong")
    ws.append((*LOAN_HEADER, "Thu gốc VND", "Chi gốc VND"))
    for row in detail:
        ws.append(row)
    ws = book.create_sheet("Nguon")
    ws.append(("Mã nguồn", "SHA-256"))
    for meta, digest, _ in parts:
        ws.append((meta["ref"], digest))
    data = BytesIO()
    book.save(data)
    with out.open("xb") as f:
        f.write(data.getbuffer())


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for key in ("cashbook", "loanbook", "report", "out"):
        parser.add_argument(key, type=Path)
    args = parser.parse_args()
    try:
        check(args.cashbook, args.loanbook, args.report, args.out)
    except (ValueError, OSError, BadZipFile, InvalidFileException) as e:
        parser.exit(2, f"Chưa đạt: {e}\n")
