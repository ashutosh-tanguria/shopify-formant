# Deploy FORMANT

## Vercel storefront preview

1. In the Vercel dashboard, choose **Add New → Project** and import `ashutosh-tanguria/shopify-formant` from GitHub.
2. Keep the root directory at the repository root and the framework preset set to **Other**. Leave the build and output overrides off so `vercel.json` supplies the install command, build command, output directory and routes.
3. Choose **Deploy**. Once it is ready, open the deployment URL and check the homepage, a product link and the demo bag.

No environment variables are required. `npm run build:vercel` validates the project and stages the site assets for Vercel's CDN. One Node function serves pages, metadata and demo APIs.

The cart and wishlist use separate seven-day browser cookies and survive function restarts. All prices and stock come from the current catalog. Simultaneous writes to the same cart from multiple tabs use the last response. Demo checkout simulates an order without taking payment. The preview is marked no-index.

Optional `PUBLIC_BASE_URL` emits canonical and absolute social image URLs. Use the primary public URL if you set it.

## Local and Shopify

Run `npm ci` and `npm run dev` for the local storefront on port 4173. Set `HOST` for an intentional network bind. For a self-hosted HTTPS reverse proxy, configure `FORMANT_SECURE_COOKIE=1` to use secure cookies.

For live commerce, use the Shopify theme in `theme/`. See [Shopify setup](SHOPIFY.md).
