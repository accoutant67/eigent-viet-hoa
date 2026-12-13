"""Round-trip three independent synthetic XLSX sources through the checker CLI."""
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from openpyxl import Workbook, load_workbook

checker = Path(__file__).with_name("check-b03-financing-cash.py")
CASH = [
    ("BANK-01", "2025-02-18", "1121", "IN", 120_000_000),
    ("BANK-02", "2025-09-03", "1121", "OUT", 90_000_000),
]
DEBT = [
    ("V1", "2025-02-18", "LOAN-A", "DRAW", 120_000_000, "BANK-01", "CONTRACT-1"),
    ("V2", "2025-09-03", "LOAN-A", "REPAY_PRINCIPAL", 90_000_000, "BANK-02", "PAYMENT-1"),
    ("V3", "2025-11-08", "LOAN-A", "CONVERT_EQUITY", 15_000_000, "NONCASH", "MINUTES-1"),
]
# Oracle: bank sees +120m normal draw and −90m principal. Conversion has no
# bank movement. Loan ends 90m + 120m − 90m − 15m; cash ends 200m + 30m.
REPORT = {"20": 0, "30": 0, "31": 0, "32": 0, "35": 0, "33": 120_000_000, "34": -90_000_000, "40": 30_000_000,
          "50": 30_000_000, "60": 200_000_000, "61": 0, "70": 230_000_000}
SCOPE = {"start": "2025-01-01", "end": "2025-12-31", "form": "B03-DNN-TT133-DIRECT",
         "currency": "VND", "scope": "RIENG", "approved": True, "coverageConfirmed": True,
         "financingOnly": True, "entity": "SYNTH-01", "cashScope": "CASH-01"}


def xlsx(file, sections, meta):
    w = Workbook()
    ws = w.active
    ws.title = "PhamVi"
    ws.append(("key", "value"))
    for k, v in meta.items():
        ws.append((k, v))
    for name, header, rows in sections:
        ws = w.create_sheet(name)
        ws.append(header)
        for row in rows:
            ws.append(row)
    w.save(file)
    w.close()


def test(base, name, *, cash=CASH, debt=DEBT, report=REPORT,
         end_balance=105_000_000, wrong_scope=None, error=None, opening_loan=90_000_000, closing_cash=230_000_000):
    base = base / name
    base.mkdir()
    a, b, c, z = (base / (key + ".xlsx") for key in ("cash", "debt", "report", "result"))
    xlsx(a, [("SoTien", ("id", "date", "account", "direction", "grossVND"), cash),
             ("SoDuTien", ("openingVND", "closingVND"), [(200_000_000, closing_cash)])],
         dict(SCOPE, ref="BANK"))
    xlsx(b, [
        ("ChiTietVay", ("id", "date", "loan", "event", "principalVND", "bankId", "voucher"), debt),
        ("SoDuVay", ("loan", "openingVND", "closingVND"), [("LOAN-A", opening_loan, end_balance)]),
    ], dict(SCOPE, ref="LOAN"))
    xlsx(c, [("ChiTieu", ("indicator", "currentVND"), report.items()),],
         {**SCOPE, "ref": "REPORT", **(wrong_scope or {})})
    cmd = [sys.executable, str(checker), *(str(x) for x in (a, b, c, z))]
    proc = subprocess.run(cmd, check=False, capture_output=True, text=True)
    if error:
        assert proc.returncode == 2 and error in proc.stderr and not z.exists(), proc.stderr
    else:
        assert proc.returncode == 0, proc.stderr
        w = load_workbook(z, data_only=True)
        actual = {x[0]: x[2] for x in w["SoatXet"].iter_rows(min_row=3, values_only=True)}
        assert actual == report, actual
        assert w["SoDuVay"]["F2"].data_type == "n" and w["SoDuVay"]["F2"].value == end_balance
        assert len(list(w["DoiChieuDong"].values)) == len(debt) + 1
        w.close()
        original = z.read_bytes()
        rerun = subprocess.run(cmd, check=False, capture_output=True, text=True)
        assert rerun.returncode == 2 and z.read_bytes() == original, rerun.stderr
    print("PASS", name)


with TemporaryDirectory() as tmp:
    p = Path(tmp)
    test(p, "gross")
    test(p, "netted_same_cash", report={**REPORT, "33": 30_000_000, "34": 0}, error="B03 [33]")
    test(p, "conversion_fake_cash_same_total", report={**REPORT, "31": 15_000_000, "34": -105_000_000}, error="B03 [31]")
    test(p, "conversion_got_bank", debt=DEBT[:2] + [(*DEBT[2][:5], "BANK-02", DEBT[2][6])],
         error="không phải dòng tiền")
    test(p, "missing_bank", cash=CASH[:1], error="Thiếu, dùng lại")
    test(p, "extra_bank", cash=CASH + [("BANK-03", "2025-03-01", "1121", "IN", 1_000)],
         error="toàn bộ sổ tiền")
    test(p, "principal_mismatch", cash=[CASH[0], (*CASH[1][:4], 91_000_000)], error="Thiếu, dùng lại")
    test(p, "incorrect_debt_rollforward", end_balance=120_000_000, error="Số dư vay cuối kỳ")
    test(p, "wrong_entity", wrong_scope={"entity": "SYNTH-02"}, error="khác đơn vị")
    test(p, "no_fx_support", report={**REPORT, "61": 1}, error="B03 [61]")
    test(p, "missing_line", report={k: v for k, v in REPORT.items() if k != "31"}, error="Thiếu chỉ tiêu")
    test(p, "amount_formula", cash=[(*CASH[0][:4], "=1+119999999"), CASH[1]], error="Cần giá trị tĩnh")
    test(p, "bad_cash_rollforward", closing_cash=229_999_999, error="Sổ tiền không khớp")
    test(p, "wrong_opening_equal_delta", report={**REPORT, "60": 199_000_000, "70": 229_000_000}, error="B03 [60]")
    test(p, "new_draw", cash=[(*CASH[0][:4], 125_000_000), CASH[1]],
         debt=[(*DEBT[0][:4], 125_000_000, *DEBT[0][5:]), *DEBT[1:]],
         report={**REPORT, "33": 125_000_000, "40": 35_000_000, "50": 35_000_000, "70": 235_000_000},
         end_balance=110_000_000, closing_cash=235_000_000)
