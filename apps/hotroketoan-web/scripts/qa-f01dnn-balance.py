"""Independent XLSX fixtures for F01-DNN column review."""
from io import BytesIO
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from hashlib import sha256

from openpyxl import Workbook, load_workbook

SCRIPT = Path(__file__).with_name("check-f01dnn-balance.py")
HEAD = ("account","name","openingDebit","openingCredit","periodDebit","periodCredit","closingDebit","closingCredit")
# Independent journal: capital/opening bank 100m. Selling on credit 20m
# (Dr131-A Cr511); collect another customer's advance 5m (Dr112 Cr131-B).
# Then close 511→911→4212, 20m each movement.
M = 1_000_000
ROWS = [
    ("112", "Tiền gửi ngân hàng", 100*M, 0, 5*M, 0, 105*M, 0),
    ("131", "Phải thu của khách hàng", 0, 0, 20*M, 5*M, 20*M, 5*M),
    ("411", "Vốn đầu tư của chủ sở hữu", 0, 100*M, 0, 0, 0, 100*M),
    ("4212", "Lợi nhuận sau thuế chưa phân phối năm nay", 0, 0, 0, 20*M, 0, 20*M),
    ("511", "Doanh thu bán hàng và cung cấp dịch vụ", 0, 0, 20*M, 20*M, 0, 0),
    ("911", "Xác định kết quả kinh doanh", 0, 0, 20*M, 20*M, 0, 0),
]
TOTAL = ("TOTAL","Tổng cộng",100*M,100*M,65*M,65*M,125*M,125*M)


class TrialBalance(unittest.TestCase):
    def setUp(self):
        temp=TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.dir=Path(temp.name)

    def source(self, name, tab, sheet_rows, meta=None, money_format=None):
        w=Workbook()
        w.active.title="PhamVi"
        w.active.append(("key","value"))
        for pair in {
            "start":"2025-01-01","end":"2025-12-31","currency":"VND","regime":"TT133",
            "form":"F01-DNN","scope":"RIENG","approved":True,"complete":True,"level":"ONE-APPROVED-LEVEL",
            "entity":"DN-THU","ref":name,"chartRef":"COA-25",**(meta or {})
        }.items():
            w.active.append(pair)
        s=w.create_sheet(tab)
        s.append(HEAD)
        for row in sheet_rows: s.append(row)
        if money_format: s["C2"].number_format=money_format
        p=self.dir/(name+".xlsx")
        w.save(p)
        return p

    def probe(self, draft_rows=ROWS, total=TOTAL, error=None, meta=None, money_format=None):
        s=self.source("LEDGER","SoDaKhoa",ROWS)
        d=self.source("F01","F01-SoatXet",[*draft_rows,total],meta,money_format)
        raw=[p.read_bytes() for p in (s,d)]
        out=self.dir/"out.xlsx"
        got=subprocess.run([sys.executable,str(SCRIPT),str(s),str(d),str(out)],capture_output=True,text=True,timeout=10)
        self.assertEqual(raw,[p.read_bytes() for p in (s,d)])
        if error is not None:
            self.assertEqual(got.returncode,2,got.stderr)
            self.assertIn(error,got.stderr)
            self.assertFalse(out.exists())
            return
        self.assertEqual(got.returncode,0,got.stderr)
        reopened=load_workbook(BytesIO(out.read_bytes()))
        self.assertEqual(list(reopened["DaDoiChieu"].values)[2:],[*ROWS,TOTAL])
        self.assertEqual(reopened["DaDoiChieu"]["H4"].data_type,"n")
        self.assertEqual([c.value for c in reopened["DauVet"]["C"][1:]],[sha256(b).hexdigest() for b in raw])
        second=subprocess.run([sys.executable,str(SCRIPT),str(s),str(d),str(out)],capture_output=True,timeout=10)
        self.assertEqual(second.returncode,2)

    def test_exact_six_column_xlsx(self):
        self.probe(list(reversed(ROWS)))

    def test_equal_totals_do_not_hide_reallocation(self):
        rows=list(ROWS)
        rows[1]=("131",ROWS[1][1],0,0,21*M,5*M,21*M,5*M)
        rows[0]=("112",ROWS[0][1],100*M,0,4*M,0,104*M,0)
        self.probe(rows,error="112 / periodDebit")

    def test_netting_keeps_debit_credit_equal_but_fails_source_match(self):
        rows=list(ROWS)
        rows[1]=(*rows[1][:6],15*M,0)
        self.probe(rows,(*TOTAL[:6],120*M,120*M),error="131 / closingDebit")

    def test_parent_detail_mix(self):
        self.probe([*ROWS,("1311","Chi tiết",0,0,0,0,0,0)],error="Không trộn mã cha")

    def test_metadata_wrong_chart(self):
        self.probe(meta={"chartRef":"OTHER-25"},error="cùng đơn vị và danh mục")

    def test_percent_is_not_vnd(self):
        self.probe(money_format="0%",error="Cần số nguyên VND")

    def test_one_dong_mismatch_in_declared_total(self):
        self.probe(total=(*TOTAL[:6],125*M-1,125*M-1),error="Dòng tổng không khớp")


if __name__=="__main__":
    unittest.main()
