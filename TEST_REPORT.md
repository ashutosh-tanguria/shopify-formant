# FORMANT V3 verification

## Homepage motion update

- Chromium verified the repeating three-chapter cycle, Pause and Play, focus pauses, all six alternate card images, and the touch Angle control.
- The six Object Studies were exercised in both scroll directions and from the chapter index. The reduced-motion view displayed all six inline. Desktop and mobile hero and story captures were visually checked.
- Build, 15 API tests, 39 live routes, 65 Chromium responsive checks, Firefox and WebKit smoke tests, and Shopify Theme Check passed. The Lighthouse numbers below describe the original V3 verification.

## Build and server

- Node build passed. It checked 41 theme JSON/schema files, JavaScript syntax, section and snippet references, and 38 responsive media sets.
- All 15 Node HTTP tests passed. Coverage includes the canonical catalog, variant pricing, quantity and availability, atomic bundles, cart persistence and isolation, wishlist, form and checkout simulation, and invalid API requests.
- Canonical URLs, Product and Article structured data, breadcrumbs and the no-index policy were checked against a local server with a configured base URL.
- No GLB files or viewer scripts remain in the active source.

## Chromium

The live browser suite exercised campaign chapter switching, forward and backward pinning, reload, resizing, reduced motion, keyboard focus, variant galleries, pricing, stock, carts, search, sorting, filters, quick shop, wishlist, recently viewed products and shared Studio configurations. It visited 39 routes, checked 65 route-width pairs across 320px through 2560px, and captured 32 desktop and mobile screenshots. Screenshots were reviewed for composition, clipping, galleries and navigation. The 320px manifesto overflow and small finish and newsletter targets were fixed and retested.

The offline Chromium fixture passed 15 route-width cases with mocked APIs.

## Firefox and WebKit

Each engine passed five live route checks and predictive search. WebKit used the packaged headless engine with missing Ubuntu runtime libraries supplied from temporary local packages.

## Shopify

Shopify CLI Theme Check passed with zero errors and zero warnings. An authorized Shopify development store was unavailable, so live Liquid rendering, Theme Editor interaction, native checkout, Payments, Markets and merchant apps remain unverified.

## Performance

Lighthouse 13.6 measured the final local homepage in headless Chromium with its mobile preset, simulated 150 ms RTT, 1.6 Mbps throughput and 4× CPU slowdown. The run scored 98 for performance and 100 for accessibility. LCP was 2.1 s, CLS was 0.083, total blocking time was 50 ms, and transfer size was 399 KiB. Contrast and target-size audits passed.

The local preview is intentionally marked no-index. No field INP, physical-device or live Shopify performance data was collected.

[Desktop home](docs/screenshots/v3/home-desktop.jpg) · [Mobile home](docs/screenshots/v3/home-mobile.jpg) · [Visual checks](docs/screenshots/v3/)
