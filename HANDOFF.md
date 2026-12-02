# FORMANT V3 handoff

- Reworked the existing preview in place. The campaign, collections, six detail pages, journal, support and Studio share the same mineral-paper visual system and photography.
- Migrated the desktop story to locally bundled GSAP with native scrolling, responsive cleanup and a reduced-motion static layout.
- Extended the existing cart, filtering, search and wishlist flows. Studio prices and availability use canonical catalog variants and checkout remains a simulation.
- Removed leftover model files, the legacy viewer and its source generators. The pre-existing user-supplied archives predate this work.
- Updated the native Shopify source under `theme/`. Theme Check covers static structure. An authorized unpublished Shopify store is still required for live checkout and Theme Editor verification.

Run `npm ci && npm run dev` from this directory. See [TEST_REPORT.md](TEST_REPORT.md) for measured results and [docs/SHOPIFY.md](docs/SHOPIFY.md) for store setup.
