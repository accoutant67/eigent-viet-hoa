"""Test the browser's downloadable workbook against the documented synthetic oracle.

Usage: CHROMIUM_PATH=/path/to/chromium python scripts/qa-annual-book-download.py http://127.0.0.1:4791
"""
import io
import os
import sys
from collections import Counter

from openpyxl import load_workbook
from playwright.sync_api import expect, sync_playwright


def check_workbook(book):
    assert book.sheetnames == [
        "Pham vi", "Nhat ky", "So tien doi chung", "Can doi tai khoan",
        "B01 soat xet", "B02 soat xet", "B03 soat xet", "Lich so lieu cho B09",
    ]
    assert book["Pham vi"]["B1"].value == "Không nộp"
    assert tuple(book["Pham vi"].values)[1] == ("Kỳ", "2025-01-01", "2025-12-31")
    sides, per_voucher, regular = Counter(), Counter(), Counter()
    cash_legs = []
    for voucher, date, _, phase, _, code, account, side, amount in list(book["Nhat ky"].values)[1:]:
        assert date.startswith("2025-") and isinstance(account, str)
        assert type(amount) is int and amount > 0 and side in ("D", "C")
        signed = amount if side == "D" else -amount
        sides[(account, side)] += amount
        per_voucher[voucher] += signed
        if phase == "regular":
            regular[account] += signed
        if account in ("111", "112"):
            cash_legs.append((voucher, date, account, side, amount, code))
    assert len(per_voucher) == 22 and not any(per_voucher.values())
    balances = {}
    for account, _, od, oc, debit, credit, ed, ec in list(book["Can doi tai khoan"].values)[1:]:
        assert (debit, credit) == (sides[account, "D"], sides[account, "C"]), account
        assert od - oc + debit - credit == ed - ec, account
        balances[account] = (od - oc, ed - ec)
    for account in ("511", "632", "6422", "821", "911"):
        assert balances[account][1] == 0, account

    b01 = {row[0]: row[1:3] for row in list(book["B01 soat xet"].values)[1:5]}
    assert b01["Tài sản"] == (1_800_000_000, 2_830_000_000)
    for i in (0, 1):
        assert b01["Tài sản"][i] == b01["Nợ phải trả"][i] + b01["Vốn chủ sở hữu"][i]
        assert b01["Tiền"][i] == balances["111"][i] + balances["112"][i]
    b02 = dict(list(book["B02 soat xet"].values)[1:])
    sales, cost, admin, tax = -regular["511"], regular["632"], regular["6422"], regular["821"]
    assert (sales, cost, admin, tax) == (1_200_000_000, 350_000_000, 400_000_000, 90_000_000)
    assert b02["Trước thuế"] == sales - cost - admin
    assert b02["Sau thuế"] == b02["Trước thuế"] - tax == balances["4212"][0] - balances["4212"][1] == 360_000_000

    register = [(ref.split("/")[0], date, account, side, amount, code)
                for ref, date, account, side, amount, code in list(book["So tien doi chung"].values)[1:]]
    assert len(register) == 9 and Counter(register) == Counter(cash_legs)
    signed_by_code = Counter()
    for _, _, _, side, amount, code in register:
        signed_by_code[code] += amount if side == "D" else -amount
    assert signed_by_code == {"01": 990_000_000, "02": -450_000_000, "03": -180_000_000,
                              "05": -50_000_000, "07": -90_000_000, "21": -330_000_000, "31": 500_000_000}
    b03 = dict(list(book["B03 soat xet"].values)[1:])
    for code, expected in signed_by_code.items():
        assert b03[code] == expected, code
    assert all(v == signed_by_code[k] for k, v in b03.items() if k.isdecimal())
    assert (b03["Hoạt động kinh doanh"], b03["Hoạt động đầu tư"], b03["Hoạt động tài chính"]) == (
        220_000_000, -330_000_000, 500_000_000)
    assert b03["Lưu chuyển thuần"] == sum(signed_by_code.values()) == 390_000_000
    assert b03["Đầu kỳ"] == b01["Tiền"][0]
    assert b03["Cuối kỳ"] == b03["Đầu kỳ"] + b03["Lưu chuyển thuần"] == b01["Tiền"][1] == 1_390_000_000


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),
                                         args=["--no-sandbox", "--single-process", "--disable-gpu"])
    page = browser.new_page(accept_downloads=True, viewport={"width": 390, "height": 820})
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append(request.url))
    page.goto(sys.argv[1] + "/bctc.html")
    expect(page.locator("#bctc-run")).to_be_enabled()
    expect(page.locator("#bctc-download")).to_be_disabled()
    elem = lambda key: page.locator("#annual-book-" + key)
    expect(elem("save")).to_be_disabled()
    expect(elem("case")).to_have_value("balanced")
    elem("run").click()
    expect(elem("result")).to_contain_text("2.830.000.000")
    elem("save").click()
    expect(elem("choice").get_by_role("button", name="XML (chưa xác minh)")).to_be_disabled()
    elem("cancel").click()
    expect(elem("downloads").locator("a")).to_have_count(0)
    elem("save").click()
    elem("xlsx").click()
    with page.expect_download() as response:
        elem("downloads").locator("a").click()
    assert response.value.suggested_filename.lower().endswith("khong-nop.xlsx")
    check_workbook(load_workbook(io.BytesIO(response.value.path().read_bytes()), data_only=True))
    elem("run").click()
    expect(elem("downloads").locator("a")).to_have_count(0)
    cases = {"mismatch": "Dòng CT01/1.", "missing": "Sổ tiền đối chứng thiếu dòng."}
    for scenario, evidence in cases.items():
        elem("case").select_option(scenario)
        expect(elem("save")).to_be_disabled()
        expect(elem("downloads").locator("a")).to_have_count(0)
        elem("run").click()
        expect(elem("result")).to_contain_text("Đã chặn xuất")
        expect(elem("result")).to_contain_text(evidence)
        expect(elem("save")).to_be_disabled()
        expect(elem("downloads").locator("a")).to_have_count(0)
        expect(elem("choice")).not_to_be_visible()
    elem("case").select_option("balanced")
    elem("run").click()
    expect(elem("save")).to_be_enabled()
    expect(elem("result")).to_contain_text("2.830.000.000")
    assert not errors, errors
    assert all(u.startswith(sys.argv[1] + "/") or u.startswith("blob:") for u in requests), requests
    browser.close()
print("PASS: 22 vouchers, nine cash records, B01-B02-B03 reconciled from browser XLSX, 1 VND mismatch and missing register row blocked; native XML disabled")
