# TRAYN V5 — More Nutrition study and proposed direction

Study date: 7 November 2026 (Asia/Calcutta).

**Original stage: research, proposal and static compositions. At the close of this study, no V5 application source, dependency installation, working build or deployment had been created.** The owner permitted compositions. The scenes, headline and interactions below record that original proposal. V4 and the live Shopify storefront are separate projects.

**Later implementation note — 7 November 2026:** the owner subsequently authorized the V5 build and image-generated illustrations, then requested a fiery slipstream and bold red instead of a flat ribbon/pink treatment. [V5 is now published; see its implementation and verification record](../../v5/README.md). The product story uses generated `fiery-slipstream.png` with scroll-linked translation, rotation and scale; the smooth uniform SVG band was removed. UI red is `#e50914`, with no ivory ambient overlay on the red field. The actual printed pouch artwork remains unchanged. Preparation uses `mixing-illustration.png`, captioned **Illustrated preparation guide**, rather than claiming genuine product photography. [Provenance and saved prompts](../../v5/assets/ASSET_NOTES.md) cover the three generated illustrations. The historical palette/ribbon proposal and media wishes below are preserved as the original study; these later choices refine its implementation. The implementation record documents the completed checks and Sites collection version 8; this document preserves the original study.

## Sources and verification

- [More Nutrition concept campaign](https://more-nutrition.webflow.io/) — desktop and phone Chrome inspection, interaction checks and supporting text read.
- [Eduard Bodak’s project case study](https://www.eduardbodak.com/work/more-nutrition) — primary account of intent and credits.
- [Awwwards entry](https://www.awwwards.com/sites/more-nutrition) — previously inspected during the shortlist; the current supporting web read timed out, so no new award verification is claimed.
- [Official UK product destination](https://morenutrition.co.uk/products/more-protein-iced-matcha-latte) — separate commercial page, visually reviewed with its nutrition and laboratory-analysis disclosures.

Bodak describes an exploratory concept rather than a conventional commissioned client project. He explains the aim as a clear product experience with 3D visuals and carefully integrated transitions and interactions. His credits identify Somefolk for design, Future Three and Bodak for development, Bodak for web animation and Tobias Anderssohn for **3D design**. The live footer also credits Psychologie.Biz for copywriting. These are creator/source credits, not evidence of conversion performance.

### Evidence map

The following records observed states. The proposal starts in the next section.

| Inspected source/state | Observation | Design lesson or limit |
|---|---|---|
| Campaign desktop opening | Oversized wordmark, purchase route, partial tub and three circular facts; green/ivory fields, annotations and white loops. | Product, identity and information can share an opening. |
| Campaign scroll | Curved slogan, framed looping portraits, then a roughly 5,734 px sticky canvas stage: one tub is reframed around benefits, followed by flavour imagery. | Continuity works; its duration is not a V5 target. Canvas observation does not establish a live 3D engine. |
| Campaign interactions | Comparison anchor reaches a table; reviews include a drink scene and working carousel; cross-sell navigation changes pack/name/buy target. | Different sections serve distinct decisions. |
| Campaign phone | Chapter links disappear; videos stack; a roughly 4,700 px sticky stage remains. | Reflow alone does not shorten the experience. |
| Campaign close | Product/buying composition and support links; credits opened. | Preserve an actionable close. |

Campaign figures include 20 g protein, 95% less sugar and 85 mg caffeine; it also presents weight-loss and comparison assertions. These belong to that source, not TRAYN.

The UK store’s nutrition disclosure was opened and changed to its per-serving view, where 18 g protein was observed. Laboratory-analysis disclosure exposed dated report links. The campaign/store difference is a reminder to synchronize current formulation and measurement basis; this study does not establish its cause or independently verify nutritional claims.

Desktop inspection used approximately 1746 × 796 CSS pixels; phone used 390 × 845. A final phone footer screenshot timed out although its links were checked in the DOM. Touch hardware, reduced motion, no-JavaScript behavior, checkout, stock and comprehensive accessibility/performance were not audited. No cart, checkout or form was submitted.

## Original V5 thesis: Chocolate, every day

Bring TRAYN into daylight: tactile, energetic and approachable, with the actual black/silver/red pouch anchoring a warm ivory world. Make flavour desirable, the scoop understandable and preparation easy. The product stays familiar while its context changes.

This differs from V4’s dark cinematic journey through material and inspection. V5 is a compact product poster followed by three useful demonstrations, then a clear reading area and buying close. It takes the reference’s commitment to a single product without adopting its visual grammar or benefits parade.

**CHOCOLATE. EVERY DAY.** is the proposed campaign headline, not an approved replacement for **FUEL YOUR POTENTIAL**. Retain the approved phrase as a secondary brand line where the composition supports it. The existing premium voice, “For those who expect more,” remains a useful tone reference. Headline hierarchy should be settled before implementation.

Palette: warm ivory `#f3ede3`, cocoa `#281910`, black, silver and packaging red `#f82030`. Keep Barlow Condensed as the display baseline and Manrope for facts and controls. Cocoa comes from the flavour context; red supplies a decisive preparation beat. Generated italic lettering is not a newly approved brand font.

### Adapt, reinterpret or omit

| Reference principle | V5 response | Boundary |
|---|---|---|
| Product and facts introduced together | Adapt: one actual pouch, clear identity, shop link and qualified inline facts. | No three-circle badge arrangement or oversized borrowed wordmark composition. |
| Persistent product changes context | Reinterpret as Flavour / The scoop / The mix. | Shorter sequence; no copied benefit-card loops or invented pack surfaces. |
| A continuous graphic path connects the product scenes | Reinterpret through TRAYN’s own red-and-silver slipstream, extending the package’s sweep into the page. | Author its route around TRAYN’s content; preserve the printed package and keep facts readable. |
| Expressive imagery and use context | Reinterpret through real chocolate-drink preparation and daylight still life. | No fabricated UGC, tilted portrait-video wall or reused source media. |
| Comparisons, reviews and cross-selling | Omit from the present proposal. | No corresponding TRAYN evidence or current multi-product range justifies them. |
| Repeated purchase opportunities | Adapt as opening, persistent shop route and compact close. | No simulated cart, quantity or variant controls. |
| Distinctive source styling | Omit green/lime, handwriting, thick white loops and the curved slogan band. | Original layout, pacing and brand typography are required. |

### The slipstream connects the scroll scenes

Following the owner’s question about More Nutrition’s swirls, make TRAYN’s red-and-silver slipstream an explicit proposed motion element. Its purpose is to carry attention from the pouch through flavour, the scoop and preparation. The current compositions show the slipstream on the package only; this extension has not yet been illustrated or implemented.

Keep the actual printed artwork fixed. Animate a separate ribbon aligned with the package’s lower sweep so it appears to continue into the surrounding scene. Preserve the recognisable broad red curve and narrower silver accents, with controlled highlights and depth. Its route should serve the reading order:

- **Opening into flavour:** the external sweep emerges from the pouch’s lower curve and leads toward the flavour image. Passing behind the pouch and selected imagery establishes depth without covering the logo or headline.
- **The scoop:** the curve opens into a quieter framing edge beside the measured serving and label facts. It settles while the visitor reads; the numbers and dry-basis qualifier remain stationary and unobscured.
- **The mix and close:** the sweep leads toward the preparation image, then resolves as a restrained edge beside the final pouch and shop action. Keep it outside the drink; its movement does not represent actual mixing or demonstrate a product property.

Use one coherent path through these scenes. Avoid adding unrelated ribbons to every component. Reverse scrolling should retrace the same handoff. Phone layouts use shorter local reveals or static crops, while reduced motion retains complete still compositions. No extra pinning or delayed access is justified solely to display the ribbon.

## Four-part storyboard

### 1. An ivory product poster

**Question:** What is it, and where do I buy it?

Open with a central approved front pouch, large legible campaign type and generous ivory space. Use an editorial caption for **Belgian Chocolate / Whey protein concentrate / 500 g** and a clear **Shop Belgian Chocolate** link to the existing [Shopify product](https://traynnutrition.com/products/trayn-whey-rich-chocolate). The pouch and headline must read separately, even where they share the poster’s visual axis.

Keep a compact factual line: **23 g protein (dry basis) · 0 g added sugar · 15 servings**. Place **per approximately 33 g serving; 500 g pack** directly with it, so the serving-based figures are qualified and the pack count is unambiguous. These are printed product facts, not animated counters or promises about a drink made with milk.

Do not pin the hero. A modest initial settle is optional; readable content and the buying route exist immediately. On phones compose identity, headline, pouch, facts and CTA in normal flow rather than forcing everything into a fixed viewport. A compact shop route remains available without covering the bottom of the content.

**Acceptance:** category, flavour and destination are apparent before the visitor enters the story; no essential letters are hidden; no loading gate, decorative control cluster or motion requirement delays buying.

### 2. A short product stage: Flavour / The scoop / The mix

**Question:** What does this product offer, what is a serving, and how is it prepared?

Use three purposeful changes in field and context, connected by the proposed red-and-silver slipstream above. Desktop may retain the same approved front image as a two-dimensional layer, changing crop, scale and position within believable limits. No continuous rotation, new top/side view or pouch opening can be inferred from the available front image.

- **Flavour:** an appetizing actual prepared-drink photograph or genuine powder detail brings Belgian Chocolate into daylight. The pack stays recognizable without occupying every frame. Avoid cocoa-origin scenery or ingredients that imply an unsupported formulation.
- **The scoop:** place approximately **33 g** beside an actual measured serving image and the qualified label facts. Keep protein’s dry-basis wording visible. This is an explanation of the printed serving, not a new dose recommendation or an assertion that every scoop weighs exactly 33 g.
- **The mix:** change the field to red and show **approximately 33 g with 200 ml cold water or milk**, followed by stirring or shaking until well mixed. A **Water / Milk** choice can change preparation context or imagery. These are preparation choices, not flavour variants or SKUs. Powder-label values stay the same; milk adds its own nutrients, so do not present an invented finished-drink total. **Contains milk, even when mixed with water** remains explicit.

Proposed maximum desktop stage: **250–300 svh total**, including the viewport occupied by the stage, subject to visual review. It is a ceiling, not a scrolling quota. Provide ordinary links to each topic and an obvious route past the sequence. Each change must add information rather than hold a product pose.

On phones use three flowing still or short sections, with no long pin. Choosing Water/Milk must not move the controls or hide text. Reduced motion presents complete static compositions and retains the choice without decorative travel.

**Acceptance:** all three purposes are understandable independently; reverse scrolling leaves content coherent; anchors reach real headings; focus or touch never has to wait for a transition. Preparation information remains available without selecting a control or playing video.

### 3. Read the pack

**Question:** Can I inspect exactly what I am choosing?

Return to compact ivory reading space. Place a useful-sized front/back/label viewer alongside the approved product content. On phones stack the viewer and text. Explicit image buttons select the supplied views, with accessible selected states and optional user-initiated enlargement. Do not simulate a turntable.

Ingredients and the milk allergen should be visible. Native disclosures can contain the complete nutrition and amino-acid tables, recommended usage, storage and warnings. Preserve printed values, qualifications and original wording. Let expanded content increase page height; avoid a nested scroll box for primary reading. This chapter is practical and less monumental than V4’s silver inspection scene.

**Acceptance:** the label opens legibly; keyboard and touch can reach every view; any modal supports Escape and focus return. Full information survives no JavaScript. Manufacturer areas remain blank in the displayed back/label images, as instructed.

### 4. One product, one buying destination

**Question:** What happens next, and where can I resolve practical questions?

Close with a compact actual pouch, Belgian Chocolate identity, 500 g pack summary and the same direct Shopify action. Follow with useful product/support questions and real delivery/returns destinations when confirmed. No manifesto, cross-sell carousel or oversized borrowed wordmark is needed.

The prototype should not add a second cart, quantity stepper, fake stock state or flavour selector. If a later build displays price or availability, refresh the current Shopify record and establish how it remains current. Do not make such values permanent campaign artwork. Missing dispatch times, policies, testimonials and laboratory claims stay absent until supplied.

**Acceptance:** the CTA reaches the actual product; repeated actions have consistent wording and destination; buying and support stay reachable throughout the page. Shopify owns the transaction.

## Static compositions and their limits

- [Hero composition](v5-compositions/v5-chocolate-every-day-hero.png) and [saved prompt](v5-compositions/v5-chocolate-every-day-hero-prompt.md).
- [Your Mix composition](v5-compositions/v5-your-mix.png) and [saved prompt](v5-compositions/v5-your-mix-prompt.md).

These stills establish palette and composition; they do not yet depict the external slipstream’s scroll choreography.

These generated images explore composition, hierarchy and light. They are not production assets, approved packaging artwork or photographs of the actual prepared product. The first image conveys a useful poster direction, but redraws the pack/logo, partly obscures the headline and introduces stronger italic lettering. Its facts footer retains dry-basis and added-sugar wording but omits the approximately 33 g serving basis; the final hero needs that note visibly adjacent to the figures. Those shortcomings must not be carried into implementation. Use the actual approved pack and logo and keep the headline readable. The preparation composition establishes the red field and ivory hierarchy, but likewise redraws the pouch and uses a conceptual drink. Replace it with genuine product photography before representing it as TRAYN’s prepared drink. Its measurement label should become **Approx. 33 g / 1 heaped scoop**, preserving the printed serving wording. Chocolate fragments are flavour props, not proof of the actual ingredient form.

## Media and content needed

Reuse the approved [front](../../v3/shopify/assets/belgian-chocolate-wpc-front-retail.webp), [displayed back](../../v3/shopify/assets/belgian-chocolate-wpc-back-manufacturer-blank.webp) and [enlarged label](../../v3/shopify/assets/belgian-chocolate-wpc-label-manufacturer-blank.webp). The [retail content/provenance record](../../v3/shopify/product-content/belgian-chocolate/README.md) and [exact description](../../v3/shopify/product-content/belgian-chocolate/description.html) govern facts and disclosures.

New media needs are small: one genuine prepared-drink photograph for the flavour scene, an actual measured powder/scoop photograph and two or three preparation stills. Water/milk alternatives need real matching imagery if their appearance changes. A short mixing clip is optional; captions and steps must work without it. Neither a 3D model nor generated UGC is required.

Only Belgian Chocolate is current. Do not revive the three future flavours. The selected business USP about standards and pre-release testing needs documented practices before becoming an operational claim; see the [evidence requirements](../trayn-launch-plan/TRAYN_USP_and_Differentiation.md).

## Acceptance before a later build is ready

- Check desktop, short laptop, tablet and compact phone layouts. No horizontal overflow, clipped headline, tiny qualifiers or persistent action covering reading content.
- Keep controls usable by keyboard, touch and screen reader. Use real headings/links, clear focus, readable contrast and no hover-only information. Facts remain text rather than image-only artwork.
- Reduced motion removes pins and decorative movement while preserving every scene. No JavaScript retains facts, images, disclosures and shopping links.
- Load a complete recognizable opening promptly. Use responsive images and test real phone delivery; reference awards do not establish performance.
- Confirm the current commerce destination and label basis before publication. Reviews, comparisons, dispatch promises, report badges and prices require their own current evidence.

## Original next decision and later implementation

The study recommended reviewing the daylight poster direction, four-part structure, short three-purpose stage, headline and media plan before creating the application. The compositions supported that review; no application or deployment was created as part of the study.

The owner has since authorized creation and illustrations. [V5 implementation is in progress](../../v5/README.md), with a labelled illustrated preparation guide and separate generated chocolate-flavour illustration. The actual approved pack remains unchanged. Genuine preparation photographs can be added later; they are not required to proceed with this authorized build. Verification and publication will be recorded when completed.
