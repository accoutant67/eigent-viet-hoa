"""Read the three synthetic browser fixture files with independent parsers, never live data."""
import sys
from pathlib import Path

import openpyxl
import xlrd

root = Path(sys.argv[1])
main = xlrd.open_workbook(root / 'main.xls').sheet_by_name('05')
one, two = [
    list(openpyxl.load_workbook(root / name, read_only=True, data_only=False).active.values)[1:]
    for name in ('one.xlsx', 'two.xlsx')
]
assert len(one) == 13 and len(two) == 6
assert one[0][2] == '000000000001' and isinstance(one[0][2], str)
res = [x for x in two if x[1] == 'Cư trú']
non = [x for x in two if x[1] == 'Không cư trú']
assert len(res) + len(non) == len(two) and len(res) and len(non)
income_res = sum(x[3] for x in one) + sum(x[4] for x in res)
income_non = sum(x[4] for x in non)
tax_res = sum(x[6] for x in one) + sum(x[5] for x in res)
tax_non = sum(x[5] for x in non)
expected = [income_res + income_non, income_res, income_non, tax_res + tax_non, tax_res, tax_non]
assert expected == [43_100_000, 35_100_000, 8_000_000, 3_710_000, 2_110_000, 1_600_000]
assert [main.cell_value(row - 1, 20) for row in (60, 61, 62, 73, 74, 75)] == expected
print('xlrd + openpyxl: 6 synthetic values match, 13 + 6 source rows, ID remains text.')
