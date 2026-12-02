# Shopify setup

The current Online Store 2.0 source is `theme/`. From the project directory, run `npm ci` then `npm run build` to synchronize local motion and typography assets. With Shopify CLI installed, run:

```bash
shopify theme check --path theme
shopify theme dev --path theme --store YOUR-DEV-STORE.myshopify.com
```

The second command needs access to an authorized development store. Keep the theme unpublished while verifying it.

Import the catalog as draft products. Verify each SKU, finish, price, location and inventory before enabling sales. Assign variant images using `catalog/media-manifest.csv`. Create category collections and add filters using Search & Discovery. Assign products and optional custom images to the campaign and finish blocks, then set collection and page destinations in the header and editorial cards.

Create a Studio page using `page.configure`, add a block for each object, and select which items are included by default. Create a saved-objects page with `page.wishlist`, then link it from the header. Create a journal blog and configure the homepage journal section. Add store-approved pages, contacts and policies before publishing.

Test native product forms, AJAX cart, section rendering, predictive search, settings reload, draft product availability, Markets, and a test-mode checkout on the authorized store. See [the merchant handbook](MERCHANT_HANDBOOK.md).
