"""Synthetic independent XLSX checks: run python scripts/qa-b03-trade-cash.py."""
from hashlib import sha256
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

from openpyxl import Workbook, load_workbook

SCRIPT = Path(__file__).with_name("check-b03-trade-cash.py")
# Independent fixture: opening 200m; 110m collection, 110m trade payment
# including settled VAT; machine goes to [21] -33m. Closing is 167m.
# 22m receivable and 44m trade payable are unpaid, so no bank rows.
MOVES = [
    ("THU-01", "2025-09-03", "NH-01", "IN", 110_000_000),
    ("CHI-02", "2025-09-05", "NH-01", "OUT", 110_000_000),
    ("MAY-03", "2025-09-10", "NH-01", "OUT", 33_000_000),
]
CLASS = [(*m, code, proof) for m, code, proof in zip(
    MOVES, ("01", "02", "OTHER_CASH_REVIEWED"), ("BC-01", "BN-02", "BN-MAY"))]


class TradeCash(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.dir = Path(temp.name)

    def workbook(self, name, sheet, header, rows, changes=None, number_format=None):
        w = Workbook()
        w.active.title = "PhamVi"
        w.active.append(("key", "value"))
        for pair in {
            "ref": name, "entity": "DN-GIA-LAP", "cashScope": "NH-01-2025",
            "start": "2025-01-01", "end": "2025-12-31", "form": "B03-DNN-TT133-DIRECT",
            "scope": "RIENG", "currency": "VND", "approved": True,
            "coverageConfirmed": True, **(changes or {}),
        }.items():
            w.active.append(pair)
        data = w.create_sheet(sheet)
        data.append(header)
        for row in rows:
            data.append(row)
        if number_format:
            data["E2"].number_format = number_format
        path = self.dir / (name + ".xlsx")
        w.save(path)
        return path

    def probe(self, *, amounts=(110_000_000, -110_000_000), movements=MOVES,
              classification=CLASS, changes=None, number_format=None, expected=None):
        core = ("id", "date", "account", "direction", "grossVND")
        inputs = [
            self.workbook("SO", "SoTien", core, movements, number_format=number_format),
            self.workbook("CHUNG-TU", "PhanLoai", (*core, "indicator", "voucherRef"), classification, changes),
            self.workbook("BAO-CAO", "ChiTieu", ("indicator", "currentVND"), zip(("01", "02"), amounts)),
        ]
        original = [p.read_bytes() for p in inputs]
        out = self.dir / "review.xlsx"
        result = subprocess.run([sys.executable, str(SCRIPT), *map(str, (*inputs, out))],
                                check=False, text=True, capture_output=True, timeout=10)
        self.assertEqual(original, [p.read_bytes() for p in inputs])
        if expected:
            self.assertEqual(result.returncode, 2, result.stderr)
            self.assertIn(expected, result.stderr)
            self.assertFalse(out.exists())
            return
        self.assertEqual(result.returncode, 0, result.stderr)
        with out.open("rb") as f:
            output = load_workbook(f)
            self.assertEqual([(c.value, c.data_type) for c in output["SoatXet"]["C"][2:]],
                             [(110_000_000, "n"), (-110_000_000, "n")])
            self.assertEqual([c.value for c in output["DauVet"]["C"][1:]],
                             [sha256(b).hexdigest() for b in original])
            self.assertEqual(output["DoiChieuDong"]["F4"].value, "OTHER_CASH_REVIEWED")
        again = subprocess.run([sys.executable, str(SCRIPT), *map(str, (*inputs, out))],
                               check=False, capture_output=True, timeout=10)
        self.assertEqual(again.returncode, 2)

    def test_gross_reopens(self):
        self.assertEqual(200_000_000 + 110_000_000 - 110_000_000 - 33_000_000, 167_000_000)
        self.probe()

    def test_same_net_wrong_gross(self):
        self.assertEqual(110_000_000 - 110_000_000, 100_000_000 - 100_000_000)
        self.probe(amounts=(100_000_000, -100_000_000), expected="B03 [01]")

    def test_capex_misclassified_in_draft(self):
        self.probe(amounts=(110_000_000, -143_000_000), expected="B03 [02]")

    def test_unpaid_invoice_addition(self):
        self.probe(classification=[*CLASS, ("CHUA-THU", "2025-12-03", "NH-01", "IN", 22_000_000, "01", "HD-99")],
                   expected="lệch chứng từ")

    def test_missing_classification(self):
        self.probe(classification=CLASS[:-1], expected="Thiếu phân loại")

    def test_source_wrong_period(self):
        self.probe(changes={"start": "2024-01-01"}, expected="Sai phạm vi")

    def test_wrong_format_must_not_pass(self):
        self.probe(number_format="0.00%", expected="Định dạng không phải số VND")


if __name__ == "__main__":
    unittest.main()
