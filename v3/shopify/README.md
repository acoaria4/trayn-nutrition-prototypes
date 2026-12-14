# TRAYN Shopify theme — V3 Slipstream

**Unpublished audit fixes — 23 October 2026:** `codex/v3-seo-audit-fixes` adds metadata, brand/breadcrumb markup, support/catalogue links, product-specific approved content blocks and native blog/article templates. The original campaign styling, animation bundle and settings are preserved. See [implementation status](docs/SEO_FIXES_2026_10_23.md) and [product/business information needed](docs/PRODUCT_INPUT_REQUIRED.md). No Shopify upload or live content change was made.

**Verified live baseline — 23 October 2026:** All 59 native theme files in `assets/`, `config/`, `layout/`, `locales/`, `sections/`, `snippets/` and `templates/` were downloaded from published theme `192621379872` and synchronized here, including current editor settings. Shopify-generated JSON comments are preserved. See [REPO_SYNC_2026_10_23.md](docs/REPO_SYNC_2026_10_23.md), the [file hash manifest](docs/LIVE_BASELINE_2026_10_23.json) and the [SEO audit](docs/SEO_AUDIT_2026_10_23.md). No audit fixes or public deployment were included. Changes under `scripts/` support reading the downloaded JSON and serving local assets on Windows; they are excluded from uploads.

An independent Shopify Online Store theme under `v3/shopify/`. Current live theme: `192621379872`, TRAYN V3 — Silver Identity, published to `traynnutrition.com` on 17 October 2026. It restores the silver header logo and adds a subtle red GET BUILT accent while retaining the phone scroll improvements, compact layout and commerce controls. The previous live theme remains saved in Shopify; the V3 showcase and Sites collection are unchanged. Shopify renders the storefront with Liquid; existing GSAP sequences are bundled as theme assets. See docs/LIVE_DEPLOYMENT.md for the deployment record.

Published layout update: the shop artwork and desktop headings are smaller, purchase spacing is tighter, and GET BUILT has half its previous pinned distance. See docs/COMPACT_LAYOUT.md.

Published branding/cart update: red header logo, original silver footer logo, TRAYN Nutrition website naming, native quantity steppers, cleaner price formatting and refined empty/filled carts. Review at `http://127.0.0.1:4180/?demo=cart&review=brand-cart#purchase`; this opt-in demo uses sample prices/stock with checkout disabled. See docs/BRAND_CART.md.

## Store and scope

- Store: `trayn-nutrition.myshopify.com`; primary domain `traynnutrition.com`.
- Featured product selected by handle: `trayn-whey-rich-chocolate` (confirmed in the connected store on 15 October 2026).
- Price, product variants, quantity rules and availability are read from Shopify at render time. Nothing creates or updates inventory, products, prices, orders or policies.
- The shop gallery uses Shopify media or a section image override first. The known Belgian Chocolate product falls back to a seamless chocolate-ribbon composition with responsive artwork; unrelated products do not inherit that image. The hero and inspector keep the original pouch artwork. See docs/FLAVOUR_FLOW.md for the current asset files and exact generation prompt.
- GET and BUILT travel together from opposite sides by up to 280 px on desktop and 150 px on mobile. Movement begins before the poster reaches its centered position, followed by a dedicated hold of 320 px desktop / 210 px mobile. The decorative rule and its separate animation beat are removed. The desktop phrase occupies one large line with more side space; phones keep a stacked composition held nearer the header to avoid an empty upper half. Type is capped against viewport height. This replaces the late, short natural-scroll effect; it does not restore the old long shared product pin. The red reading-section wipe runs from 72% to 24% of the usable viewport, using the introduction as its trigger. Touch scrolling on text does not cancel it; control focus and intentional control taps settle it immediately.
- The hero keeps the measured sticky header and 2,040 px scroll distance. Home adds a direct Shop link and purchase panel before GET BUILT. Product URLs show the purchase panel directly without the hero.
- Native product forms work without JavaScript. JavaScript adds cart drawer feedback, quantity changes by line-item key, removal, server-rendered totals, stock errors and a compact mobile add-to-cart bar. Checkout uses the standard Shopify checkout submission.
- The cart is a native modal dialog with focus containment, Escape dismissal and focus restoration. Its 250 ms entry uses transform only; keyboard/reduced-motion entry is immediate. Prices and reading content do not animate.
- Label artwork remains explicitly transcribed from the supplied printer PDF, separate from the commerce record. The direct product page does not inherit the showcase's 500 g WPC specifications. Other products do not inherit this data either.
- No subscriptions, bundles, customer-account template customization or checkout extensions are included. Subscription-only products are blocked rather than submitted without a selling plan.

## Setup and review

```sh
npm ci
npm run build
npm run check
npm run theme:check
PLAYWRIGHT_BROWSERS_PATH=/private/tmp/trayn-playwright-browsers npm test
npm run preview
```

Run these from this directory. Local review is at `http://127.0.0.1:4180/`; it approximates Liquid rendering and explicitly disables live commerce. Its captured catalog snapshot has no photography and is unavailable by default. Browser tests isolate simulated availability and cart responses; fixtures are never uploaded as catalog data. Shopify's renderer and the unpublished theme preview remain the authority for store behaviour.

For a Shopify development preview after signing in:

```sh
npm run theme:dev
```

`build` compiles `scripts/storefront-entry.js` and `scripts/desktop-motion.js`. It layers the commerce, mobile motion, mobile chapter, feedback and support styles in `scripts/` over the frozen V3 CSS snapshot. It also bundles `scripts/collection.css` and `scripts/product-gallery.css` into `assets/trayn-pages.css` for collection and product pages. Edit these sources and run the build to regenerate the assets. Theme sections remain editable. Keep `scripts/import-v3.mjs` for reference only, as rerunning the import would overwrite edited Liquid sections.

### Local jury preview

This optional mode renders the retail product with sample stock, responsive images, a simulated cart, checkout disabled and local copies of the public policies. It requires the Node module `sharp` installed locally or available through `NODE_PATH`. From this directory in PowerShell, run the following after building.

```powershell
if (!(Test-Path -LiteralPath 'preview/policies.json')) {
  node --use-system-ca scripts/preview-policies.mjs
}
$env:JURY_PREVIEW = '1'
$env:PORT = '4193'
node scripts/preview.mjs
```

Open [the local store](http://127.0.0.1:4193/). The policy script reads public pages and saves a local snapshot. Run it separately to refresh the snapshot. The preview runs on loopback and never submits orders. Speed measurements omit the live Shopify service, CDN and third-party scripts. Use a fresh shell for the default preview.

For a local Contact timing comparison, run `node scripts/profile-contact.mjs 4193` with the preview port. The script measures a direct visit and a visit after screenshot comparisons. It saves both browser traces and the full frame timings summary in `artifacts/contact-profile/`. Run it separately from the browser suite to limit timing noise.

### Label and storefront copy

The label section shortcuts and nutrient highlights use the approved 2711 × 3600 artwork. If that artwork changes, check the coordinates in `scripts/motion/interactions.js` and rerun `tests/label-navigation.test.mjs` at phone and desktop widths. The original PDF remains available without JavaScript.

The Belgian Chocolate summary in `snippets/purchase-panel.liquid` only substitutes cocoa and mixing details for the original campaign introduction when the full original summary matches. The refund layout adds headings at known sentence boundaries and links the store email where it appears in the order instructions. These display changes leave the merchant records intact.

### Homepage sharing image

The homepage uses the merchant's selected sharing image when available. Its fallback, `assets/trayn-whey-share.jpg`, is a 1200 × 630 capture of the Belgian Chocolate hero. To regenerate it after changing the campaign, run `node scripts/share-card.mjs` from this directory in a second shell while the jury preview is running. Set `PORT` to the same preview port in both shells. The capture uses the local theme, hides storefront controls and leaves the original pack artwork untouched.

## Theme editor

Choose the featured product in Theme settings → Featured product, or override it in the home Featured product section. An optional Shop image setting in the featured/product sections supports a separate merchant-provided composition. Home sections can be reordered, removed or restored. Hero copy, mindset copy, contact introduction and delivery notes have editor settings. Prices and stock stay in the Shopify product editor. Decorative scroll sequences are settled in the theme editor so editing does not pin the canvas.

## Upload and package

```sh
npm run package
npm run theme:push -- --theme 'TRAYN V3 Slipstream — Store Preview' --strict --json
```

The push script creates an **unpublished** theme. Do not repeat it to update an existing preview; use its exact returned theme ID instead:

```sh
shopify theme push --store trayn-nutrition.myshopify.com --theme THE_RETURNED_PREVIEW_ID --strict
```

Never use `--live`, `--publish` or `--allow-live` without a new explicit launch request. Theme archives contain only `assets`, `config`, `layout`, `locales`, `sections`, `snippets` and `templates`. Local tooling, fixtures, screenshots, credentials and the prototype collection are excluded.

## Before customer launch

The connected Belgian Chocolate record has no images or description and reported zero total inventory at inspection. Shopify's actual variant availability—not an assumption based on the inventory count—controls the buttons. Add approved product photography and confirmed description/specifications, confirm the printer artwork matches the product being sold, and review stock/overselling policy. Enter confirmed delivery information and store policies. Payments, shipping zones/rates, tax settings and a complete test order still need verification in the store before launch. No test order or charge is created by the local tests.
