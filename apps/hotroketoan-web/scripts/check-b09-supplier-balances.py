"""Reconcile two reviewed TT133 FY2025 supplier snapshots, not a filing generator."""
from argparse import ArgumentParser
from importlib import import_module
from io import BytesIO
from pathlib import Path
from zipfile import BadZipFile

from openpyxl import Workbook
from openpyxl.utils.exceptions import InvalidFileException

reader = import_module("check-b03-financing-cash")
base = reader.shared
DATES = ("2025-12-31", "2024-12-31")
SCOPE = {**base.SCOPE, "form": "TT133-B09-DNN-V3B-V9A-B01A-331",
         "goingConcern": True, "supplierBalancesOnly": True}
HEADERS = {
    "So331": ("snapshot", "supplier", "account", "debitVND", "creditVND", "ledgerRef"),
    "BenLienQuan": ("snapshot", "supplier", "related", "confirmationRef"),
    "B09": ("line", "closing", "opening"),
    "B01a": ("line", "closing", "opening"),
}
NOTE = ("V.3b", "V.3b-RELATED", "V.9a", "V.9a-RELATED")


def compare(sheet, rows, expected):
    values = {}
    for code, close, opening in rows:
        k = code.value
        if k not in expected or k in values:
            raise ValueError(f"{sheet}: mã chỉ tiêu lạ hoặc trùng")
        values[k] = (base.money(close, 0), base.money(opening, 0))
    for k, amounts in expected.items():
        if any(v > base.MAX for v in amounts) or values.get(k) != amounts:
            raise ValueError(f"{sheet} [{k}]: bản rà {values.get(k)}, đối chứng {amounts}")


def audit(ledger, confirmations, draft, out):
    if out.suffix.lower() != ".xlsx" or out.exists() or out.is_symlink():
        raise ValueError("Cần tên XLSX mới, không ghi đè")
    sources = [reader.read_source(path, sheets, headers=HEADERS, required=SCOPE)
               for path, sheets in ((ledger, ("So331",)), (confirmations, ("BenLienQuan",)),
                                    (draft, ("B09", "B01a")))]
    if any(len({s[0][k] for s in sources}) != 1 for k in ("entity", "cashScope")):
        raise ValueError("Nguồn khác đơn vị hoặc phạm vi")
    if len({s[0]["ref"] for s in sources}) != 3:
        raise ValueError("Cần 3 nguồn có mã tham chiếu riêng")
    amounts, related = {}, {}
    for at, supplier, account, dr, cr, ref in sources[0][2]["So331"]:
        key = (at.value, base.identifier(supplier.value))
        if key[0] not in DATES or key in amounts or account.value != "331":
            raise ValueError("Sai ngày chốt, TK 331 hoặc trùng đối tượng")
        d, c = base.money(dr, 0), base.money(cr, 0)
        if d and c:
            raise ValueError("Chưa đối chứng riêng hợp đồng/bù trừ cho đối tượng có cả hai vế")
        amounts[key] = d, c, base.identifier(ref.value)
    if {day for day, _supplier in amounts} != set(DATES):
        raise ValueError("Thiếu bảng dư chi tiết ở một ngày chốt")
    for at, supplier, flag, ref in sources[1][2]["BenLienQuan"]:
        key = (at.value, base.identifier(supplier.value))
        if key not in amounts or key in related or type(flag.value) is not bool:
            raise ValueError("Trùng, sai phạm vi hoặc chưa xác nhận tình trạng bên liên quan")
        related[key] = flag.value, base.identifier(ref.value)
    if set(amounts) != set(related):
        raise ValueError("Thiếu xác nhận bên liên quan theo đối tượng/ngày chốt")
    numbers = {k: [0, 0] for k in NOTE}
    for key, (d, c, _) in amounts.items():
        i = DATES.index(key[0])
        flag, _ = related[key]
        numbers["V.3b"][i] += d
        numbers["V.9a"][i] += c
        if flag:
            numbers["V.3b-RELATED"][i] += d
            numbers["V.9a-RELATED"][i] += c
    note = {k: tuple(v) for k, v in numbers.items()}
    form = {"132": note["V.3b"], "311": note["V.9a"]}
    compare("B09", sources[2][2]["B09"], note)
    compare("B01a", sources[2][2]["B01a"], form)
    book = Workbook()
    book.active.title = "SoatB09"
    for sheet, rows in ((book.active, note), (book.create_sheet("SoatB01a"), form)):
        sheet.append(("Soát xét riêng, không phải bản nộp", *DATES))
        for k, (end, opening) in rows.items():
            sheet.append((k, end, opening))
    trail = book.create_sheet("DauVet")
    trail.append(("Ngày chốt", "Mã NCC", "Dư Nợ", "Dư Có", "Mã dòng sổ",
                  "Bên liên quan", "Mã xác nhận"))
    for key, v in sorted(amounts.items()):
        trail.append((*key, *v, *related[key]))
    notes = book.create_sheet("Nguon")
    notes.append(("Nguồn", "SHA-256"))
    for meta, digest, _ in sources:
        notes.append((meta["ref"], digest))
    buf = BytesIO()
    book.save(buf)
    with out.open("xb") as fd:
        fd.write(buf.getbuffer())


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    for name in ("ledger", "confirmations", "draft", "output"):
        parser.add_argument(name, type=Path)
    argv = parser.parse_args()
    try:
        audit(argv.ledger, argv.confirmations, argv.draft, argv.output)
    except (ValueError, InvalidFileException, BadZipFile, OSError) as e:
        parser.exit(2, f"Chưa đạt: {e}\n")
