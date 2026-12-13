"""Exercise the 05/KK guidance page locally. No login, submission or actual taxpayer data."""
import os
import sys
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROMIUM_PATH"],
                                args=["--no-sandbox", "--disable-gpu", "--single-process"])
    page = browser.new_page(viewport={"width": 390, "height": 800})
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(base + "/") else route.abort())
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "/nop-thue.html")
    field = lambda name: page.locator("#tax-" + name)
    field("form").select_option("05/KK-TNCN")
    field("year").fill("2026")
    field("type").select_option("first")
    field("period").select_option("monthly")
    field("slot").select_option("3")
    expect(field("meta")).to_contain_text("2.002235")
    for month in ("4", "5", "6"):
        field("slot").select_option(month)
        expect(field("state")).to_contain_text("CẦN RÀ")
        expect(field("notes")).to_contain_text("tháng " + month + "/2026")
        expect(field("buttons").locator("a")).to_have_count(0)
    field("slot").select_option("4")
    field("type").select_option("supplement")
    expect(field("meta")).to_contain_text("1.008327")
    expect(field("notes")).to_contain_text("đã được cơ quan Thuế chấp nhận")
    field("period").select_option("quarterly")
    field("slot").select_option("2")
    expect(field("notes")).to_contain_text("Không cộng lại tháng 4 đã khai")
    field("type").select_option("first")
    expect(field("meta")).to_contain_text("2.002235")
    expect(field("notes")).to_contain_text("tháng 5 và tháng 6/2026")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
    print("PASS Chromium 390 px: monthly boundary, April amendment, Q2 first/amendment")
