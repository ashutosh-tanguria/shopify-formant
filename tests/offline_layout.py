"""Offline rendering check using production files and mocked cart/catalog requests."""
import json
import mimetypes
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "preview" / "public"
CATALOG = json.loads((ROOT / "catalog" / "products.json").read_text())
FIXTURES = {"/api/catalog": CATALOG, "/api/cart": {"items": []}, "/api/wishlist": {"ids": []}}

def intercept(route):
    path = urlparse(route.request.url).path
    if path in FIXTURES:
        route.fulfill(json=FIXTURES[path])
    elif path.startswith("/assets/") or path in {"/app.js", "/content.js", "/style.css"}:
        asset = PUBLIC / path.lstrip("/")
        if asset.is_file():
            route.fulfill(path=str(asset), content_type=mimetypes.guess_type(asset)[0])
        else:
            route.fulfill(status=404, body="Missing asset")
    elif route.request.resource_type == "document":
        route.fulfill(path=str(PUBLIC / "index.html"))
    else:
        route.fulfill(status=404, body="Unexpected request")

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(reduced_motion="reduce")
    failures = []
    page.on("pageerror", lambda error: failures.append(str(error)))
    page.on("response", lambda response: failures.append(response.url) if response.status >= 400 else None)
    page.route("http://formant.test/**", intercept)
    for width in (320, 768, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        for path in ("/", "/product/field-01?variant=signal", "/collection", "/configure", "/support"):
            page.goto("http://formant.test" + path)
            expect(page.locator("main")).to_have_attribute("data-ready", "true")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), (width, path)
            if path == "/":
                assert page.locator(".object-scene:visible").count() == 6
            if path.startswith("/product/"):
                expect(page.locator("#p-add")).to_be_disabled()
                page.locator("[data-variant=chalk]").click()
                expect(page.locator("#p-add")).to_be_enabled()
    assert not failures, failures
    browser.close()
    print("Offline Chromium passed: 15 route-width cases with mocked APIs.")
