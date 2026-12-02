# FORMANT V3

FORMANT is a fictional hardware catalog and a working commerce demonstration. The same project contains the local Node storefront and the native Shopify Online Store 2.0 theme.

```bash
cd "/home/ashutosh-tanguria/Downloads/format late/FORMANT"
npm ci
npm run dev
```

Open [the local storefront](http://localhost:4173/). Use `npm start` for the same server entry point. `PORT` overrides the port and `HOST` overrides the default loopback bind address. The preview reads its catalog from `catalog/products.json` and runs without external services after installation.

```bash
npm run build
npm test
npm run test:browser
```

Browser tests require a running preview, Python Playwright and its Chromium, Firefox and WebKit binaries. Use `FORMANT_URL` to point at a different local port. GSAP and the fonts are installed from the lockfile and synchronized into both storefronts before start or build.

- `preview/` contains the storefront, Node routes and simulated commerce.
- `theme/` is the current Shopify theme source. The pre-existing theme archive predates V3.
- `catalog/` contains the local source of truth, draft Shopify import and media manifest.
- `docs/` contains setup, motion, provenance and visual verification references.

The cart and wishlist stay in separate seven-day browser cookies. Recently viewed products and saved Studio sets live on the device. Demo checkout creates zero orders and charges no payment. The contact and signup forms validate input and discard it.

## Host the preview on Vercel

Import this GitHub repository in Vercel with the root directory set to the repository root and the framework preset set to **Other**. The checked-in Vercel config provides the build and routing settings. The [deployment guide](docs/DEPLOYMENT.md) has the steps.

See the [merchant handbook](docs/MERCHANT_HANDBOOK.md) and [verification report](TEST_REPORT.md).
