"""Live preview browser verification. Start npm run dev before running."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("FORMANT_URL", "http://127.0.0.1:4173")
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "screenshots" / "v3"
OUT.mkdir(parents=True, exist_ok=True)
PRODUCTS = ["field-01", "drift-02", "orbit-03", "grid-04", "lift-05", "line-06"]
ROUTES = ["/", "/collection", "/collections/audio", "/collections/workspace", "/collections/wearables", "/collections/accessories", "/collections/systems", "/search?q=keyboard", "/cart", "/wishlist", "/configure", "/campaign", "/journal", "/journal/a-quieter-workspace", "/journal/sound-and-space", "/journal/the-smallest-detail", "/about", "/materials", "/design-philosophy", "/support", "/faq", "/contact", "/account", "/shipping", "/returns", "/privacy", "/terms", "/warranty", "/compatibility", "/ring-sizing", "/product-care", "/order-tracking", "/checkout"] + [f"/product/{p}" for p in PRODUCTS]

def go(page, path, code=200):
    response = page.goto(BASE + path, wait_until="load")
    assert response.status == code, (path, response.status)
    expect(page.locator("main")).to_have_attribute("data-ready", "true")
    heading = page.locator("main h1:visible")
    expect(heading).to_have_count(1)
    expect(heading).not_to_have_text("Unable to load.")
    assert "FORMANT" in page.title()
    assert "noindex" in response.headers["x-robots-tag"]
    assert page.locator("meta[name=description]").get_attribute("content")
    return heading

def overflow(page, route):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), (page.viewport_size, route)

def campaign_rotation(browser):
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.clock.install()
    go(page, "/")
    campaign = page.locator("[data-preview-campaign]")
    expect(campaign).to_have_attribute("data-running", "true")
    for title in ("focus", "quiet with you", "good form"):
        page.clock.fast_forward(6600)
        expect(page.locator(".campaign h1")).to_contain_text(title)
    toggle = page.locator("[data-campaign-play]")
    toggle.click()
    expect(toggle).to_have_text("Play")
    page.clock.fast_forward(6600)
    expect(page.locator(".campaign h1")).to_contain_text("good form")
    toggle.click()
    page.clock.fast_forward(6600)
    expect(page.locator(".campaign h1")).to_contain_text("focus")
    page.locator("[data-campaign='2']").focus()
    expect(campaign).to_have_attribute("data-running", "false")
    page.clock.fast_forward(6600)
    expect(page.locator(".campaign h1")).to_contain_text("focus")
    page.close()

    phone = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, reduced_motion="reduce")
    go(phone, "/")
    expect(phone.locator("[data-campaign-play]")).to_have_text("Play")
    for index, name in [(1, "grid"), (2, "drift")]:
        phone.locator(f"[data-campaign='{index}']").tap()
        phone.wait_for_function(f"document.querySelector('#campaign-scene picture:not(.is-outgoing) img').currentSrc.includes('/{name}-mobile-')")
        overflow(phone, "/")
    expect(phone.locator("[data-object-scene]:visible")).to_have_count(6)
    card = phone.locator("#objects [data-angle-card]").first
    angle = card.locator("[data-angle-toggle]")
    angle.tap()
    expect(angle).to_have_attribute("aria-pressed", "true")
    expect(card.locator(".alternate")).to_have_css("opacity", "1")
    angle.tap()
    expect(card.locator(".alternate")).to_have_css("opacity", "0")
    phone.close()

def exercise(page):
    go(page, "/")
    expect(page.locator(".object-stage")).to_have_class("object-stage is-pinned")
    assert page.evaluate("ScrollTrigger.getAll().filter(x => x.pin).length") == 1
    chapter = page.locator("[data-campaign='0']")
    chapter.focus()
    chapter.press("ArrowRight")
    expect(page.locator("h1")).to_contain_text("focus")
    page.locator("[data-campaign='2']").click()
    expect(page.locator("h1")).to_contain_text("quiet with you.")
    chapter.click()
    trigger = "ScrollTrigger.getAll().find(x => x.pin)"
    for fraction, name in [(0.02, "Field"), (0.19, "Drift"), (0.39, "Orbit"), (0.59, "Grid"), (0.79, "Lift"), (0.99, "Line"), (0.39, "Orbit"), (0.02, "Field")]:
        page.evaluate(f"() => {{ let t = {trigger}; scrollTo(0, t.start + (t.end - t.start) * {fraction}); }}")
        expect(page.locator(".object-index [aria-current]")).to_contain_text(name)
        scene = page.locator(f"#study-{name.lower()}-{['Field', 'Drift', 'Orbit', 'Grid', 'Lift', 'Line'].index(name) + 1:02d}")
        expect(scene).to_be_visible()
    page.locator(".object-index").get_by_role("link", name="Grid").click()
    expect(page.locator(".object-index [aria-current]")).to_contain_text("Grid")
    page.reload()
    expect(page.locator(".object-stage")).to_have_class("object-stage is-pinned")
    for width, height in [(390, 844), (844, 390), (1440, 900)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(170)
        assert page.evaluate("ScrollTrigger.getAll().filter(x => x.pin).length") == (1 if width >= 900 else 0)
    page.locator(".finish-editorial [data-variant=signal]").click()
    expect(page.locator("#hero-stock")).to_contain_text("sold out", ignore_case=True)
    assert "finish=signal" in page.url
    page.locator("#hero-buy").click()
    expect(page.locator("#p-add")).to_be_disabled()
    expect(page.locator("#p-price")).to_contain_text("17,990")
    page.locator("[data-variant=chalk]").click()
    expect(page.locator("#p-price")).to_contain_text("16,990")
    expect(page.locator("#product-image")).to_have_attribute("src", "/assets/speaker-chalk.webp")
    page.locator("[data-view=detail]").click()
    page.locator("[data-gallery-open]").click()
    expect(page.locator("#lightbox")).to_be_visible()
    page.get_by_role("button", name="Next image").click()
    page.keyboard.press("Escape")
    expect(page.locator("[data-gallery-open]")).to_be_focused()
    page.locator("#p-add").click()
    expect(page.locator(".cart-row")).to_contain_text("Mineral", ignore_case=True)
    for _ in range(2):
        page.keyboard.press("Escape")
        page.get_by_role("button", name="Open bag").click()
        expect(page.locator(".cart-row")).to_contain_text("Mineral", ignore_case=True)
    page.get_by_label("Increase quantity").click()
    expect(page.locator("#count")).to_have_text("2")
    page.keyboard.press("Escape")
    page.reload()
    expect(page.locator("#count")).to_have_text("2")
    go(page, "/cart")
    page.get_by_label("Decrease quantity").click()
    expect(page.locator("#count")).to_have_text("1")
    go(page, "/checkout")
    page.locator("#simulate").click()
    expect(page.locator("#checkout-result")).to_contain_text("No payment")

    go(page, "/collection?category=Audio&sort=price-low")
    expect(page.locator(".card")).to_have_count(2)
    expect(page.locator(".card h3").first).to_contain_text("Drift")
    page.locator("#filters").click()
    page.locator("#filter-form [name=finish]").select_option(label="Signal")
    page.locator("#filter-form [name=stock]").check()
    page.get_by_role("button", name="Apply filters").click()
    expect(page.locator("#collection-empty")).to_be_visible()
    page.go_back()
    expect(page.locator(".card")).to_have_count(2)
    page.locator("[data-open=search]").click()
    page.locator("#searchinput").fill("keyboard")
    expect(page.locator(".search-result")).to_have_count(1)
    page.get_by_role("button", name="See all results").click()
    expect(page.locator(".card h3")).to_contain_text("Grid")
    page.locator("[data-wish]").click()
    expect(page.locator("[data-wish]")).to_have_attribute("aria-pressed", "true")
    go(page, "/wishlist")
    expect(page.locator(".card")).to_have_count(1)
    page.locator("[data-quick]").click()
    expect(page.locator("#quick-photo")).to_be_visible()
    page.locator("#quickadd").click()
    expect(page.locator("#drawer [data-cart]").first).to_be_visible()
    page.keyboard.press("Escape")
    go(page, "/product/drift-02")
    expect(page.locator("#recent")).to_contain_text("Field")

    go(page, "/configure?variant=chalk&extras=lift-05")
    expect(page.locator("#total")).to_contain_text("19,480")
    page.locator("#save").click()
    page.locator("[name=finish][value=signal]").check()
    expect(page.locator("#config-add")).to_be_disabled()
    page.locator("#restore").click()
    expect(page.locator("[name=finish][value=chalk]")).to_be_checked()
    shared = page.url
    second = page.context.browser.new_page()
    go(second, urlparse(shared).path + "?" + urlparse(shared).query)
    expect(second.locator("#total")).to_contain_text("19,480")
    expect(second.locator("#count")).to_have_text("0")
    second.close()
    page.locator("#config-add").click()
    expect(page.locator("#drawer .cart-row")).to_have_count(3)
    page.keyboard.press("Escape")
    go(page, "/cart")
    for _ in range(3):
        page.get_by_role("button", name="Remove").first.click()
        page.wait_for_timeout(100)
    expect(page.locator("#full-bag")).to_contain_text("Your bag is empty.")

def capture(page, path, name):
    go(page, path)
    page.evaluate("""async () => {
      for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,22))}
      await Promise.allSettled(Array.from(document.images).filter(i=>i.currentSrc&&i.loading!=='lazy' || i.complete).map(i=>i.decode()));
      scrollTo(0,0);
    }""")
    assert not page.evaluate("Array.from(document.images).some(i=>i.complete && (i.currentSrc || i.getAttribute('src')) && !i.naturalWidth)"), path
    page.screenshot(path=str(OUT / f"{name}.jpg"), full_page=True, quality=76)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    errors, failures = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: failures.append((r.status, r.url)) if r.status >= 400 and r.request.resource_type != "document" else None)
    campaign_rotation(browser)
    exercise(page)
    go(page, "/collection")
    photos = {"field-01":"field-carbon-top", "drift-02":"drift-closed", "orbit-03":"orbit-profile", "grid-04":"grid-top", "lift-05":"lift-profile", "line-06":"line-flat"}
    for handle, photo in photos.items():
        card = page.locator(f'[data-flip-id="{handle}"]')
        card.locator(".card-img").hover()
        expect(card.locator(".alternate")).to_have_css("opacity", "1")
        expect(card.locator(".alternate")).to_have_attribute("src", f"/assets/{photo}.webp")
        assert card.locator(".alternate").evaluate("(img) => img.complete && img.naturalWidth > 0")
    for route in ROUTES:
        go(page, route)
        overflow(page, route)
    go(page, "/no-such-page", 404)
    for width in [320, 360, 375, 390, 414, 430, 768, 820, 1024, 1280, 1440, 1920, 2560]:
        page.set_viewport_size({"width": width, "height": 852})
        for route in ["/", "/collection", "/configure", "/product/field-01", "/support"]:
            go(page, route)
            overflow(page, route)
    page.emulate_media(reduced_motion="reduce")
    go(page, "/product/field-01")
    page.locator("#p-add").click()
    expect(page.locator("#drawer .cart-row")).to_have_count(1)
    page.keyboard.press("Escape")
    targets = [("/", "home"), ("/collection", "collection"), ("/search?q=keyboard", "search"), ("/cart", "bag"), ("/wishlist", "wishlist"), ("/configure", "studio"), ("/about", "about"), ("/journal", "journal"), ("/support", "support")] + [(f"/product/{name}", name) for name in PRODUCTS]
    for width, height, label in [(1440, 900, "desktop"), (390, 844, "mobile")]:
        page.set_viewport_size({"width": width, "height": height})
        for path, name in targets:
            capture(page, path, f"{name}-{label}")
        go(page, "/")
        assert page.evaluate("ScrollTrigger.getAll().length") == 0
        page.locator("[data-open=shop]" if label == "desktop" else "[data-open=menu]").click()
        page.screenshot(path=str(OUT / f"navigation-{label}.jpg"), quality=80)
    assert not errors, errors
    assert not failures, failures
    browser.close()
    print(f"Chromium passed: commerce and GSAP journey, {len(ROUTES)} routes, 65 route-width checks and 32 captures.")
    for name in ("firefox", "webkit"):
        browser = getattr(p, name).launch(executable_path=os.getenv(name.upper()))
        page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        for route in ("/", "/collection", "/product/field-01?variant=signal", "/configure", "/journal"):
            go(page, route)
            overflow(page, route)
        page.locator("[data-open=search]").click()
        page.locator("#searchinput").fill("keyboard")
        expect(page.locator(".search-result")).to_have_count(1)
        assert not errors, errors
        browser.close()
        print(f"{name.title()} passed: five live routes and predictive search.")
