"""Native Chromium/download regression; provide approved browser and two static roots."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread

from openpyxl import Workbook, load_workbook
from playwright.sync_api import sync_playwright


def upload_data(include_overlaps):
    w = Workbook()
    w.active.append(("ma_nv", "ngay", "bat_dau", "ket_thuc"))
    w.active.append(("001", "2026-12-31", "08:00", "12:00"))
    if include_overlaps:
        w.active.append(("001", "2026-12-31", "09:00", "11:00"))
        w.active.append(("001", "2026-12-31", "10:00", "13:00"))
    w.active.append(("002", "2026-12-31", "13:00", "14:00"))
    b = BytesIO()
    w.save(b)
    return b.getvalue()


def run(page, root, candidate):
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=root))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        page.goto(f"http://127.0.0.1:{server.server_port}/shifts.html")
        page.locator("#shift-holidays").fill("2026-12-31")
        page.locator("#shift-files").set_input_files(
            {"name": "gia-lap.xlsx", "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
             "buffer": upload_data(True)})
        page.locator("#shift-run").click()
        with page.expect_download() as event:
            page.locator("#shift-save").click()
        book = load_workbook(BytesIO(event.value.path().read_bytes()))
        message = page.locator("#shift-status").inner_text()
        assert "1 giữ để rà" in message
        witness = list(book["CanRa"].values)
        assert len(witness) == 3 and [r[0] for r in witness[1:]] == ["2 và 3", "2 và 4"]
        assert all(("danh sách không đầy đủ" in row[2]) == candidate for row in witness[1:])
        if candidate:
            assert "2 cảnh báo trùng ca (không liệt kê mọi cặp)" in message
        else:
            assert "2 cặp trùng" in message
        assert book["DoiChieu"]["B2"].value in (None, "")
        assert book["DoiChieu"]["B3"].value == book["DoiChieu"]["C3"].value == 60
        book.close()
        page.locator("#shift-files").set_input_files(
            {"name": "sau-sua.xlsx", "mimeType": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
             "buffer": upload_data(False)})
        assert page.locator("#shift-save").is_disabled()
        page.locator("#shift-run").click()
        with page.expect_download() as event:
            page.locator("#shift-save").click()
        book = load_workbook(BytesIO(event.value.path().read_bytes()))
        assert len(list(book["CanRa"].values)) == 1
        assert book["DoiChieu"]["B2"].value == book["DoiChieu"]["C2"].value == 240
        book.close()
        print("candidate" if candidate else "live replay", message, witness[1:])
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    for key in ("chromium", "live_root", "candidate_root"):
        cli.add_argument(key, type=Path)
    args = cli.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=str(args.chromium.resolve()),
                                    args=["--no-sandbox", "--single-process", "--disable-gpu"])
        page = browser.new_page(viewport={"width": 390, "height": 840}, accept_downloads=True)
        for live, candidate in ((args.live_root, False), (args.candidate_root, True)):
            run(page, live.resolve(), candidate)
        browser.close()
