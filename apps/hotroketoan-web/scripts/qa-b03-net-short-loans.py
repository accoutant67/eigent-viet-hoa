"""Synthetic independent figures and actual Excel readback for the CLI."""
from pathlib import Path
from subprocess import run
from sys import executable
from tempfile import TemporaryDirectory

from openpyxl import Workbook, load_workbook

CHECK = Path(__file__).with_name("check-b03-net-short-loans.py")
CASH = [
    ("S1", "2025-01-15", "BANK1", "IN", 60_000_000),
    ("S2", "2025-04-15", "BANK1", "OUT", 60_000_000),
    ("L1", "2025-03-15", "BANK1", "IN", 120_000_000),
    ("L2", "2025-06-15", "BANK1", "OUT", 90_000_000),
]
LOANS = [
    ("RAPID", "2025-01-15", "2025-04-15", True, "NET", "CONTRACT-S", "S1", "S2"),
    # Early cash repayment does not turn the original longer agreement into 3 months.
    ("ORDINARY", "2025-03-15", "2025-09-15", False, "GROSS", "CONTRACT-L", "L1", "L2"),
]
ORACLE = {"20": 0, "30": 0, "31": 0, "32": 0, "33": 120_000_000, "34": -90_000_000,
          "35": 0, "40": 30_000_000, "50": 30_000_000, "60": 200_000_000, "61": 0, "70": 230_000_000}
META = {"start": "2025-01-01", "end": "2025-12-31", "form": "B03-DNN-TT133-DIRECT",
        "currency": "VND", "scope": "RIENG", "approved": True, "coverageConfirmed": True,
        "reviewedLoanPresentationOnly": True, "entity": "SYNTH-0900", "cashScope": "BANK1"}


def write(path, ref, sheets):
    w = Workbook()
    w.active.title = "PhamVi"
    w.active.append(("key", "value"))
    for pair in dict(META, ref=ref).items():
        w.active.append(pair)
    for name, header, values in sheets:
        ws = w.create_sheet(name)
        ws.append(header)
        for row in values:
            ws.append(row)
    w.save(path)


def case(parent, title, *, cash=CASH, loans=LOANS, figures=ORACLE, ends=230_000_000, error=None):
    p = parent / title
    p.mkdir()
    a, b, c, out = [p / (key + ".xlsx") for key in ("cash", "contract", "figure", "output")]
    write(a, "BANK", [("SoTien", ("id", "date", "account", "direction", "grossVND"), cash),
                      ("SoDuTien", ("openingVND", "closingVND"), [(200_000_000, ends)])])
    write(b, "CONTRACTS", [("HopDong", ("loan", "contractDate", "maturity", "rapidReviewed",
                                        "method", "evidence", "drawBankId", "repayBankId"), loans)])
    write(c, "REPORT", [("ChiTieu", ("indicator", "currentVND"), figures.items())])
    cmd = [executable, str(CHECK), *(str(x) for x in (a, b, c, out))]
    decision = run(cmd, capture_output=True, text=True, check=False)
    if error:
        assert decision.returncode == 2 and not out.exists() and error in decision.stderr, decision.stderr
    else:
        assert decision.returncode == 0, decision.stderr
        w = load_workbook(out)
        calculated = {r[0].value: r[2].value for r in w["SoatXet"].iter_rows(min_row=3)}
        assert calculated == figures
        assert all(c.data_type == "n" for row in w["SoatXet"].iter_rows(min_row=3) for c in row[1:])
        assert w["DauVetDong"]["I2"].value == 60_000_000 and w["DauVetDong"]["J2"].value == -60_000_000
        assert len(list(w["Nguon"].values)) == 4
        w.close()
        original = out.read_bytes()
        assert run(cmd, capture_output=True).returncode == 2 and out.read_bytes() == original
    print("PASS", title)


with TemporaryDirectory() as folder:
    root = Path(folder)
    case(root, "boundary-3-calendar-months")
    case(root, "all-gross-still-same-net", figures={**ORACLE, "33": 180_000_000, "34": -150_000_000}, error="B03 [33]")
    case(root, "everything-net-same-close", figures={**ORACLE, "33": 30_000_000, "34": 0}, error="B03 [33]")
    case(root, "one-day-longer", loans=[(*LOANS[0][:2], "2025-04-16", *LOANS[0][3:]), LOANS[1]], error="kỳ hạn hợp đồng")
    case(root, "early-repay-not-original-maturity", loans=[LOANS[0], (*LOANS[1][:3], True, "NET", *LOANS[1][5:])],
         error="kỳ hạn hợp đồng")
    case(root, "rapid-unconfirmed", loans=[(*LOANS[0][:3], False, *LOANS[0][4:]), LOANS[1]], error="vòng quay")
    case(root, "reused-bank-leg", loans=[LOANS[0], (*LOANS[1][:-1], "S2")], error="dùng lại")
    case(root, "nonzero-net-not-implemented", cash=[CASH[0], (*CASH[1][:4], 55_000_000), *CASH[2:]], error="khác 0")
    case(root, "bank-balance-off-by-one", ends=229_999_999, error="số dư tiền")
    case(root, "missing-explicit-zero", figures={k: v for k,v in ORACLE.items() if k!="61"}, error="Thiếu chỉ tiêu")
    case(root, "positive-mutation",
         cash=[*CASH[:2], (*CASH[2][:4], 125_000_000), CASH[3]],
         figures={**ORACLE, "33": 125_000_000, "40": 35_000_000, "50": 35_000_000, "70": 235_000_000},
         ends=235_000_000)
