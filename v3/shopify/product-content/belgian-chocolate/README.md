# Belgian Chocolate — local retail review, 24 October 2026

## Live price verified on 7 December 2026

Shopify variant `51737000116512` has an INR compare-at price of ₹2,999 and a selling price of ₹2,499. The previous selling price was ₹2,799 with no compare-at price. The India market returned the new values, and the public product endpoint reported 299900 and 249900 paise respectively.

Google Merchant Center showed ₹2,999 regular and ₹2,499 sale on the Belgian Chocolate 500 g offer from the Shopify App API. The submitted landing page returned HTTP 200 and its offer markup reported INR 2499.00. Merchant Center still listed “Landing page not working” as a separate issue affecting visibility in India. [Merchant Center item](https://merchants.google.com/mc/items/details?a=5898107250&offerId=shopify_ZZ_10331931017504_51737000116512&language=en&channel=0&feedLabel=INR_101090689312)

The account diagnostic covered all products in India. Google's smartphone inspection fetched the submitted product URL successfully. Following the product into checkout with one pack initially returned HTTP 403 and the store could not accept orders. After store reactivation and payment setup, the same public purchase path reached an India checkout showing ₹2,499 before shipping and Razorpay as its sole payment option. Verification stopped before payment. Google acknowledged the review request on 7 December and displayed “Issue is under review”. [Google crawl result](https://search.google.com/test/rich-results/result?id=IbJc9yemPcBjv7REfg1lrg) · [Merchant Center account diagnostic](https://merchants.google.com/mc/products/diagnostics/accountissues?a=5898107250)

### India shipping verified on 7 December

Shopify's Domestic zone had one ₹99 standard rate with no order-value or weight conditions. Public estimates returned ₹99 for one pack in Bengaluru (560001), New Delhi (110001) and Mumbai (400001), and for larger test carts up to ₹7,497 in Bengaluru. The estimates supplied no delivery window. One ₹2,499 pack plus shipping came to ₹2,598. The public shipping policy directs customers to checkout for costs and times and says selected orders may qualify for free shipping. [Store shipping policy](https://traynnutrition.com/policies/shipping-policy)

The Merchant Center product calculator used the product feed and showed ₹99 for India PIN 800001. The calculator did not display a delivery estimate. The offer's detailed shipping attributes specified zero handling days and three to five days in transit. Google's separate India account service specified ₹99 flat, three business days for handling and three to five business days in transit, Monday through Friday. At the time of the audit, the offer-level attributes took precedence. [Google shipping services](https://merchants.google.com/mc/shipping/services?a=5898107250)

On 7 December the owner specified a flat ₹99 per order across India and estimated delivery in 6–8 business days from the order date. The live Shopify shipping policy now states these terms, including three business days for processing and three to five in transit. The published policy was switched from Shopify's automated template to custom wording and the free-shipping reference was removed. [Public shipping policy](https://traynnutrition.com/policies/shipping-policy)

Merchant Center's processed Belgian Chocolate offer also showed ₹99 for India, three days for both minimum and maximum handling, and three to five days for transit. The shipping attribute rule matches the exact offer ID `shopify_ZZ_10331931017504_51737000116512`. Google applied it over Shopify's incoming zero-day handling value. Google & YouTube continues to sync product data and prices, with shipping managed in Merchant Center. [Processed Google offer](https://merchants.google.com/mc/items/details?a=5898107250&offerId=shopify_ZZ_10331931017504_51737000116512&language=en&channel=0&feedLabel=INR_101090689312&tab=productdetails)

## October deployment

**Deployment update:** the owner subsequently requested Shopify deployment on 24 October 2026. The prepared description, search fields and all three images are now entered in the existing native product record, and theme `192865665312` is published. Actual price and inventory were preserved. See [the deployment record](../../docs/SHOPIFY_RELEASE_2026_10_24.md). The preparation/verification notes below describe the original local review stage; their historical “not uploaded” statements are superseded by this update.

This folder prepares the current Belgian Chocolate product for review. It does not update Shopify.

## Prepared content

- `description.html`: product introduction, exact original nutrition/amino-acid tables, ingredients, allergens, usage, storage and warnings. The confirmed label's **protein (dry basis)** measurement remains explicit.
- `product.json`: exact existing product handle/title, proposed search metadata and the ordered three-image gallery with alternative text and SHA-256 checksums. It is a review manifest, not an executable Admin API payload or an automatic import.
- `front-retail-master.webp`: lossless front master. Only the obsolete “PACKAGING CONCEPT — NOT FOR SALE” line was removed, following the owner's confirmation that the existing information/images are retail material.

The description uses `<!-- TRAYN product details -->` to separate the short buying summary from detailed information. The theme displays the summary beside the purchase controls and the detailed sections below them. Keep this marker when eventually entering the prepared native product description.

## Gallery files

1. `../../assets/belgian-chocolate-wpc-front-retail.webp` — web-optimized front, 1024 × 1536. 152,842 bytes versus the original's 170,938 bytes.
2. `../../assets/belgian-chocolate-wpc-back-manufacturer-blank.webp` — back pouch, 1024 × 1536.
3. `../../assets/belgian-chocolate-wpc-label-manufacturer-blank.webp` — readable back label, 2711 × 3600.

The manufacturer areas stay blank in both displayed back images. The original source images and original reference PDF are retained. That PDF still contains its original manufacturer information.

The front edit used the built-in image-generation tool for the blank fill. Only the bounded footer patch was integrated into the original image. The lossless master has zero changed visible pixels outside that patch and preserves the original transparency. The displayed front is a quality-90 WebP encoding of that master; normal compression differences apply. The generated full-image output is not used to replace the rest of the original artwork.

## Positioning

Owner direction: **elite, premium, no compromise on quality**.

Expressed through restrained, confident copy: “For those who expect more” and “A higher standard. Every day.” The mindset paragraph now connects discipline with high personal standards. No purity, sourcing, testing, certification, comparative superiority or performance guarantee has been added.

The original campaign headlines, section order, black/silver/red identity, compiled campaign CSS/JavaScript and motion modules remain intact. Populating native media no longer replaces the homepage chocolate scene: the full media gallery is for the product page. Homepage buying controls stay in their existing layout.

The later [premium homepage copy pass](../../docs/HOMEPAGE_COPY_2026_10_24.md) updates supporting text and the packaging heading. The owner retained FUEL YOUR POTENTIAL for the hero. Campaign structure, styles and motion remain unchanged.

## Review

- Product: <http://127.0.0.1:4184/products/trayn-whey-rich-chocolate>
- Homepage: <http://127.0.0.1:4184/>

Run `node scripts/preview.mjs` from `v3/shopify` to load this prepared content locally (`npm run preview` is equivalent when npm is configured). Default port is 4180; PORT can select another. The HTTP preview reads these local files and verifies image checksums. It labels price/stock as sample data and disables checkout. The default test renderer still supports the empty native-record fixture so missing-data regressions remain covered.

Radio thumbnails and native detail disclosures work with keyboard navigation and without JavaScript. Full images open from the selected gallery image. The native platform Product serializer remains in production; the local renderer's schema is an approximation.

## Verification

- Final full suite: **37/37 pass** (10 SEO/content render checks and 27 existing/new browser regressions).
- Chrome desktop/phone and WebKit phone verify gallery selection, full-width mobile layout, disclosures and accessibility; the gallery and disclosures also work without JavaScript.
- All original motion checks pass without weakening their assertions. One timing-sensitive WebKit compact check failed in the first run, then passed in the focused rerun and both subsequent full runs. No motion code was changed to address it.
- Local parser checks 35 Liquid files; Theme Check inspects 50 files with no offenses; the official skill validator passes all seven updated native text/code files.
- Original campaign CSS/JavaScript, motion modules, theme settings, homepage section order, V1, V2 and static V3 have no changes in this work. Only the front-image reference and mindset copy change within the campaign; the product layout/support CSS is isolated from the homepage.
- Populating the prepared product data leaves the homepage purchase scene's rendered HTML identical to the empty-record fixture, while the product page shows native media, description and detail sections.

## Later store action

Nothing has been uploaded, published or changed in Shopify. Price, stock, availability, publication and other flavours are excluded from this preparation. Native description/media entry and theme upload require a later explicit instruction. Uploading theme code alone will not populate product records.

Vanilla, Café Mocha and Cookies & Cream remain future products, outside this review. Before a later release, review native collections/sitemap/publication so new catalogue links do not promote their existing public URLs unintentionally.

## Image edit prompt

Built-in tool mode, original front WebP supplied as edit target:

Use case: precise-object-edit. Edit target: supplied TRAYN Belgian Chocolate front pouch image, 1024 x1536. Remove ONLY the small obsolete footer line 'PACKAGING CONCEPT — NOT FOR SALE' printed at the bottom of the pouch (roughly x345–675 y1347–1361). Replace that lettering with the natural unprinted black foil pouch surface matching nearby texture and lighting. This is approved retail artwork; leave that former footer area blank. Preserve every other word, logo, red/silver curve, shape, position, highlight, pouch silhouette and original canvas exactly. Preserve the transparent background/alpha. Do not redraw the whole pouch or alter its framing. In particular retain Belgian Chocolate and Net Quantity: 500 g verbatim. Exact original 2:3 aspect ratio, 1024x1536. No new text or watermark.

Working evidence, generated master output, bounded patch comparison and test logs are in `output/belgian-retail-2026-10-24/` at repository root.

