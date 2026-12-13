"""Browser regression: exact numeric declaration IDs, not merged text fragments."""
import argparse
import hashlib
import xml.etree.ElementTree as ET
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright, expect

p = argparse.ArgumentParser()
p.add_argument("dist", type=Path)
p.add_argument("menu", type=Path)
p.add_argument("chromium", type=Path)
a = p.parse_args()
raw = a.menu.read_bytes()
assert hashlib.sha256(raw).hexdigest() == "6e2cd93cc0f388fd79b51018453c1d865d4727de2c7bece48be2ffb02466bc66"
official = ET.fromstring(raw).findall("Menu")
cases = [
    ("892", "", ["N8"]),
    ("2122", "", ["Z4"]),
    ("401", "", ["79", "K1"]),
    ("842", "", ["D1"]),
    ("2032", "", ["Z5"]),
    ("953", "", ["B9"]),
    ("2075", "", ["W1"]),
    ("892", "TT89", []),
    ("0000", "", []),
]
for query, form, ids in cases:
    if not form:
        assert [x.get("ID") for x in official if x.get("MaToKhai") == query and x.findall("Validity")] == ids
class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

with ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=a.dist)) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    b = pw.chromium.launch(executable_path=a.chromium.resolve(), args=["--no-sandbox"])
    for viewport in ({"width": 390, "height": 844}, {"width": 1200, "height": 900}):
        page = b.new_page(viewport=viewport)
        page.goto(f"http://127.0.0.1:{server.server_port}/mau-htkk.html")
        expect(page.locator("#cat-status")).to_have_text("260/260 mục · đang hiện 24")
        q = page.locator("#cat-query")
        f = page.locator("#cat-form")
        for query, form, ids in cases:
            f.select_option(form)
            q.fill(query)
            expect(page.locator("#cat-status")).to_have_text(f"{len(ids)}/260 mục", timeout=1300)
            links = page.locator("#cat-results article a").evaluate_all("(as) => as.map(a => new URL(a.getAttribute('href'), 'https://example.test').searchParams.get('mau'))")
            assert links == ids, (query, form, links, ids)
        f.select_option("TT80")
        q.fill("01/GTGT")
        expect(page.locator("#cat-results article")).to_have_count(1)
        expect(page.locator("#cat-results article")).to_contain_text("Mã HTKK 842 · XML 2.8.3")
        f.select_option("TT89")
        expect(page.locator("#cat-results article")).to_contain_text("Mã HTKK 2032 · XML 3.0.9")
        page.get_by_role("button", name="Xóa bộ lọc").click()
        expect(page.locator("#cat-status")).to_have_text("260/260 mục · đang hiện 24")
        print(f"PASS {len(cases)} exact-ID cases, two named-form checks and reset; width {viewport['width']}")
        page.close()
