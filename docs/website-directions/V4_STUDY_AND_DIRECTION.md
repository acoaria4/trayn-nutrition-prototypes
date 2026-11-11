# TRAYN V4 — reference study and proposed direction

Study date: 7 November 2026 (Asia/Calcutta).

**Original stage: research and proposal. At the time of this study, no V4 application, mockup, generated media or deployment had been created.**

**Later implementation note — 7 November 2026:** the owner subsequently requested creation ("can we get creating v4"). [V4 is now published; see its implementation and verification record](../../v4/README.md). This document preserves the original study and proposed direction.

## Decisions and scope

The owner selected [MORPHO Water](https://morphowater.com/) as the main reference, supported by [Arc’teryx System 0](https://arcteryx.com/us/en/explore/system0) and [Agrumea Farm](https://www.agrumeafarm.it/en). The detailed direction below is a recommendation for review; the reference selection does not make every proposed scene an approved implementation decision.

[More Nutrition is reserved separately for V5](V5_MORE_NUTRITION_REFERENCE.md).

Chrome inspection covered MORPHO’s seven home chapters, its desktop Discover menu, the Our Water opening, its shop, case/can gallery and an expanded product disclosure. Phone inspection covered its opening, Explore menu, shop layout and buying controls at approximately 390 × 845 CSS pixels. Arc’teryx inspection covered the home/materials journey in the initial review, the mission opening, the Sperro SV campaign through its specifications and close, alternate product imagery and the durability page’s content. Agrumea inspection covered the home selector in the initial review, the Pistachio Cream detail journey, production page, category navigation and full menu, including keyboard opening and Escape closure. Its phone detail layout, ingredients/use information and gallery were also inspected.

Official supporting-page reads extended the narrative study across Arc’teryx’s five process pages and Agrumea’s Pantry, About and Experience pages, plus MORPHO’s Our Water, FAQ, Shop and Contact content. Text reads establish content and routes; they do not establish motion.

These are design observations and interpretations, not conversion results or a complete accessibility/performance audit. Reference checkout, account creation and forms were not submitted. Reduced-motion, no-JavaScript and touch hardware behaviour were not comprehensively tested. Arc’teryx’s phone home was captured in the initial review; a later phone Sperro SV screenshot repeatedly timed out, so its complete mobile product presentation remains unverified. MORPHO’s transparency destination was inaccessible in the supporting web read. No claim is made that the reference brands’ product statements were independently verified.

## What the references actually contribute

### MORPHO — continuity, scale and a coherent product world

| Observed location/state | Composition or behaviour | Interpretation | V4 response |
|---|---|---|---|
| [Home opening](https://morphowater.com/) | An isolated silver can occupies the centre of a dark field. Category and headline sit apart from the pack; the shop route stays in the header. | Space gives one ordinary object importance while keeping its category understandable. | Give the actual TRAYN pouch the lead role, with category, size and a direct buying route visible immediately. |
| First scroll sequence | The can tilts to reveal its top, enlarges, opens and frames a landscape through the aperture. The landscape then fills the screen. | The object carries attention into a broader context instead of being replaced by an unrelated section. | Adapt continuity of subject, lighting and curve. Reframe the real pouch and its silver sweep into a separately authored flavour scene. The can-aperture passage is a distinctive MORPHO sequence and will not be reproduced as a pouch portal. |
| Middle chapters | Coast/lifestyle imagery, a location globe, a Nicoya sequence and mineral information change the scale and density of attention. | A strong product world includes context and information, with clear changes of pace. | Use TRAYN’s own subject: flavour, the printed formulation, preparation and the pack. A geographic or longevity journey has no corresponding TRAYN content. |
| Mineral chapter | A large headline and a restrained set of quantities sit over a relevant water scene. | Facts receive visual importance rather than becoming a small-print interruption. | Give the label’s actual figures a calm, readable composition, with units, serving basis and qualifiers intact. |
| Later home/close | A person uses the product; a paired-pack scene returns attention to the range, followed by social content and a substantial footer. | Context eventually returns to an actionable product. | Close with the one current Belgian Chocolate product and useful buying/support information. |
| [Shop](https://morphowater.com/shop?lang=en) | Desktop separates a large product gallery from identity, pack contents, price, quantity and purchase controls. Case/can buttons change the image; disclosures expand below the buying area. | The same visual world can support straightforward commerce. | Preserve a clear shop route through the campaign. Use explicit front/back/label controls for TRAYN’s actual available views. |
| Phone opening/menu/shop | The pack stacks under the headline, with a compact Explore control and Shop link. The expanded menu contains its own scrolling visual content. Shop imagery precedes the purchase information. | Recomposition matters; desktop arrangements cannot simply be scaled down. Its numerous floating controls also consume valuable phone space. | Compose a compact first screen and a much simpler menu. Keep one useful persistent buying route; avoid stacked chat/audio/experience controls. |

At the observed desktop viewport of roughly 1746 × 796 CSS pixels, the home hero region measured about 3,504 px and the seven chapter regions together about 19,829 px before the social/footer material. These are viewport-specific DOM observations, not universal dimensions or V4 targets. V4 should retain the considered pacing while requiring substantially less travel to useful product information.

The [Our Water page](https://morphowater.com/our-water?lang=en) adds a nine-stop origin explanation. Its supporting text distinguishes illustrative nature footage from the exact product journey. Its analysis route leads to the [FAQ](https://morphowater.com/faq?lang=en), with report requests directed to contact; this study did not surface a downloadable report. The useful principle is distinguishing atmosphere, general explanation and product-specific evidence. V4 must not imply that a request link is itself a published test report.

Retain the focus, scale changes and consistency. Leave MORPHO’s aperture sequence, globe story, blue palette, thin-sans/italic-serif combination, notched floating header and seven-stop arrangement with its own identity.

### Arc’teryx — explanation connected to specific evidence

The [materials page](https://arcteryx.com/us/en/explore/system0/process/materials/) connects successive physical states through captioned imagery and concise explanations. The reading interval changes from a dark object scene into a light editorial layout. The [durability page](https://arcteryx.com/us/en/explore/system0/process/durability/) names particular assessments and field feedback, then relates them to design decisions. This is more informative than an isolated quality slogan.

The [mission page](https://arcteryx.com/us/en/explore/system0/mission/) connects motivation, operations, services and an actual product. The [Sperro SV page](https://arcteryx.com/us/en/explore/system0/sperrosv/) gives product identity and shop links at the opening and retains a compact purchase panel through the story. Large feature/context images eventually give way to a pale specifications layout and selectable product imagery. Shopping and explanation remain independently reachable.

| Observed relationship | V4 adaptation | What stays source-specific |
|---|---|---|
| Specific object, short explanation, caption or evidence | Put actual ingredients and label information beside the relevant pack view or product photograph. | Circularity programme, recycled-material chain, named partners and service claims. |
| Dark material scene followed by a quiet light reading interval | A paper-silver information chapter gives the eyes a rest and makes product particulars feel deliberate. | The same scene order, Roman numerals and abstract-object staging. |
| Persistent, compact product/shop panel | A clear direct shop route remains available while the visitor explores. | Men’s/women’s choices, garment benefits and service entitlements. |
| Substantial specifications after the campaign | Provide full nutrition, amino acids, ingredients, allergens and directions in a proper reading space. | Fabric/testing vocabulary and an implied TRAYN manufacturing or lab programme. |

The remaining official process pages—[repairability](https://arcteryx.com/us/en/explore/system0/process/repairability/), [circular behaviour](https://arcteryx.com/us/en/explore/system0/process/circularity/) and [closing the loop](https://arcteryx.com/us/en/explore/system0/process/close-the-loop/)—connect claims to operations and distinguish current practice from future ambition. For TRAYN, any standards explanation must be grounded in its own records.

### Agrumea — desire followed by practical detail

The [Pistachio Cream detail page](https://www.agrumeafarm.it/en/dispensa/smeralda) moves from a large flavour title and isolated jar into sensory description, ingredients/allergens, use/storage, sizes/shelf life and serving photography. The desktop practical information uses clear divisions; on a phone it becomes a generous single column. The gallery changes from product identification to a person serving the food, giving the imagery a new purpose.

The [production page](https://www.agrumeafarm.it/en/produzione) balances large agricultural imagery with a plain availability table. Its category control moves between citrus and dried fruit. The full menu uses oversized, varied alignment on a strong orange field. These are source observations, not a proposed TRAYN colour/type treatment.

| Observed relationship | V4 adaptation | What stays source-specific |
|---|---|---|
| Large flavour title, then the product and its use | Make Belgian Chocolate an identifiable sensory chapter, followed by understandable particulars. | Multi-product wheel, Sicilian provenance and farm lineage. |
| Appetite imagery and factual tables share a coherent page | Let prepared-product photography coexist with exact printed information. | Organic/producer-origin implications or a cocoa-farm story. |
| Gallery supplies use context after the isolated pack | Use genuine preparation/finished-drink imagery when available. | Source photography, jars, orchard scenery and serving rituals. |
| Shop links lead to an external retailer | Keep the direct TRAYN product destination obvious from the opening onward. | A shop link available mainly through a later menu/footer. |

The [Pantry](https://www.agrumeafarm.it/en/dispensa), [About](https://www.agrumeafarm.it/en/chi-siamo) and [Experience](https://www.agrumeafarm.it/en/experience) pages reinforce the same connection between evocative introduction and concrete particulars. Their subjects do not justify inventing analogous TRAYN history or sourcing.

## Proposed V4 thesis

**From the pack to your daily ritual.** This is a working direction, not a replacement for the approved hero headline.

Open with a confident, complete product composition. Carry the visitor from the pouch’s foil and silver curve into Belgian Chocolate, then let the page become calm and precise enough to inspect the product. Show how it is prepared and close with a clear choice to shop.

MORPHO leads the experience through focus and continuity. Arc’teryx informs how explanation meets evidence. Agrumea informs flavour desire and the transition into practical detail. The narrative and compositions follow TRAYN’s one current product.

## TRAYN identity and content boundaries

- Retain **FUEL YOUR POTENTIAL** as the hero headline. The approved supporting attitude is “For those who expect more.”
- Build the visual world from foil black, graphite, silver and the pouch’s red. Existing reference values are `#090909`, `#151313`, `#f5f4f0`, `#c8c4c0` and `#f82030`. Cocoa warmth belongs primarily in the flavour imagery.
- Keep Barlow Condensed 800 for display type and Manrope for reading/control text. These are TRAYN’s existing assets; adopting MORPHO’s serif pairing would weaken its own identity.
- Use Belgian Chocolate WPC as the single current product. The confirmed label states 500 g, 15 servings, an approximately 33 g scoop, 23 g protein **(dry basis)** and 0 g added sugar. It contains milk. Keep measurement bases and qualifications with the figures.
- Preserve exact ingredients, warnings and printed values. Do not import competitor claims, reviews, certifications or performance comparisons.
- The selected business positioning “Chosen to a standard. Tested before release.” needs documented practices and evidence before it becomes a public operational claim. The page can express the existing quality commitment without fabricating lab results or a batch programme.

## Proposed five-scene storyboard

The five scenes keep facts and label inspection together so a visitor can verify information in one place.

### 1. The product, immediately

**Visitor question:** What is TRAYN, and where can I buy it?

Desktop pairs the large retained headline with the real front pouch on a nearly black field. A concise category/flavour/size line and **Shop Belgian Chocolate** route are present from the first frame. Supporting copy stays short. The pack has enough surrounding space for its silver and red artwork to carry the composition.

After this complete opening, one short desktop scroll passage reframes the pouch and its actual silver curve. A matching direction of light/curve hands attention to the flavour image. This is a change of framing between separately authored subjects, not a literal transformation of foil into chocolate or a fabricated pouch opening.

On phones, stack headline, dominant but compact pack, one concise facts line and shop action in a deliberately composed first screen. Avoid a separate strip of competing statistic badges. The opening uses normal scrolling on phones; short landscape screens can flow naturally.

**Reduced motion:** a complete static opening followed by the flavour composition in normal flow.

**Acceptance:** product category, flavour and buying route are understandable without scrolling; the pack and headline do not overlap; buying does not depend on completing motion. If used, the desktop handoff should need no more than roughly one additional viewport of travel, subject to the later visual prototype.

### 2. Belgian Chocolate

**Visitor question:** What is the flavour experience?

Give the flavour its own full-width dark composition with a large Belgian Chocolate title and a single strong image. The preferred final subject is the actual prepared drink, lit to reveal its surface and texture. A small real powder/scoop image can supply a second distance of attention. The pouch need not reappear in every frame.

The entry continues the direction of the opening’s silver curve, then settles. A quiet silver edge or light transition leads into the factual chapter. The existing generated chocolate artwork can inform atmosphere while the direction is discussed; it must not be presented as photography of the prepared TRAYN drink.

On phones use a separately chosen crop and visible title/copy in ordinary page flow. In reduced motion use the same finished composition without travel.

**Acceptance:** the scene communicates the one available flavour; text remains readable; it makes no sourcing or ingredient-origin implication. No extra hold is added solely to prolong the reveal.

### 3. Know your whey — facts and inspection together

**Visitor question:** What exactly am I choosing, and can I inspect it?

Move to a paper-silver field with dark reading text. Desktop places a substantial front/back/label viewer alongside a concise factual summary. Keep the ingredient list and milk allergen easy to find. Printed nutrition and amino-acid data expand in native disclosures within this same chapter, rather than being repeated elsewhere.

The chapter opens with the approved product facts, not an animated count-up. A short brand commitment may introduce the information. Any later testing/report content must have its actual evidence and scope before inclusion.

Front, back and label are explicit controls. Changing them swaps the available approved images; it does not simulate a continuous rotation through unseen surfaces. Zoom is optional, user initiated and accessible. A brief entry settles before inspection, and focus or touch settles it immediately.

On phones the viewer and summary stack. Keep ingredients/allergen information visible, and let the longer tables expand with the page. A per-serving/per-100 g choice may follow the established V3 pattern; printed values and the protein dry-basis qualifier stay intact. No nested reading viewport is required.

**Reduced motion:** all content is present in its settled state; image controls and disclosures remain fully usable.

**Acceptance:** a visitor can compare the summary with the label without leaving this chapter; full tables are reachable by keyboard and touch; opening content does not move a control out from under the user; no facts depend on an animated reveal.

### 4. Make it part of your day

**Visitor question:** How do I prepare and store it?

Use a small sequence of genuine product stills: measure the powder, add it to the stated liquid amount, and show the finished drink. Two or three images are enough. The existing label directions specify approximately 33 g with 200 ml cold water or milk, then stirring or shaking until mixed. Full usage, storage and warnings remain accessible as labelled product information.

Desktop can pair a large finished-drink image with the steps, using unequal image sizes to distinguish detail from result. Phones show the steps in a straightforward vertical sequence. They are visible together without a compulsory scroll-to-unlock sequence.

**Reduced motion:** the same still images and complete steps.

**Acceptance:** imagery illustrates the actual product and directions; no new dose or health advice is introduced; reading the steps does not require playing a video.

### 5. Choose TRAYN

**Visitor question:** Am I ready to buy, and what practical questions remain?

Return to the pouch on black at a useful product scale. Pair it with a compact identity/pack summary and a direct **Shop Belgian Chocolate** action. This return adds decision information rather than replaying the opening reveal. Follow with concise questions, delivery/returns links and support based on the actual approved store information.

For the later Sites prototype, the proposed buying destination is the existing Shopify product. A second cart/checkout is unnecessary for this direction. If a future build displays price or availability, those values need a current commerce source; they must not be invented or copied into permanent decorative artwork.

Phones use a compact product summary and clear action, followed by native questions in normal flow. The primary shop route remains in the header during the journey, so the final chapter is an additional opportunity rather than a gate.

**Reduced motion:** the final composition is already settled.

**Acceptance:** the destination is the actual Belgian Chocolate product rather than a generic homepage; buying/support questions are easy to reach; no newsletter, manifesto or social wall interrupts the decision.

## Navigation, page rhythm and motion

Use TRAYN’s logo, short **Our Standard** and **Inside the Pack** anchors, and the explicit primary shop action. Our Standard can lead into the approved commitment and factual reading chapter. Questions can remain in the footer and final section. On phones use a short text menu with a clear close/focus-return path. Do not reproduce the reference’s notched header, large promotional menu panels or simultaneous floating chat/audio controls.

The intended rhythm is **dark product → dark flavour → quiet silver facts → preparation imagery → dark product choice**. One clear change of surface marks the important shift from desire to inspection. Red is a controlled brand signal rather than the background of every chapter.

Only the opening-to-flavour handoff is a candidate for a short desktop pin. Everything after it uses natural content height. Reading, product controls and buying stay still. Micro-interactions acknowledge actions; they do not extend a film. Reduced motion has complete authored compositions, and a static/no-JavaScript route must preserve reading and navigation when a build is later authorised.

Compared with the separate static V3 concept, this proposal removes the standalone GET BUILT interruption, brings product identity and shopping into the opening, joins facts with pack inspection, and gives preparation a useful role. It does not impose V3’s fixed 2,040 px hero distance on V4. The existing Shopify storefront remains a separate source and destination.

## Media available and media needed

Paths below are relative to the repository root. No media was created in this study.

| Media | Existing source | Intended role and limit |
|---|---|---|
| Approved current front | `v3/shopify/assets/belgian-chocolate-wpc-front-retail.webp` | Hero, viewer and final product choice. Preserve original artwork and silhouette. |
| Approved displayed back | `v3/shopify/assets/belgian-chocolate-wpc-back-manufacturer-blank.webp` | Back inspection. Preserve blank manufacturer areas. |
| Approved enlarged label | `v3/shopify/assets/belgian-chocolate-wpc-label-manufacturer-blank.webp` | Legible label inspection with the same blank-area treatment. |
| Existing sweep | `v3/shopify/assets/hero-slipstream.svg` | TRAYN-derived continuity of curve. It is graphic geometry, not a product model. |
| Existing foil atmosphere | `v3/shopify/assets/tension-hero-1672.webp` and `tension-detail-1672.webp` | Generated campaign atmosphere; not a physical product macro photograph. |
| Existing flavour art | `v3/shopify/assets/belgian-chocolate-flavour-flow-1536.webp` | Generated flavour artwork; not ingredient/origin evidence or a prepared-drink photograph. |
| Product data/provenance | `v3/shopify/product-content/belgian-chocolate/description.html`, `product.json` and README | Exact label/retail content and gallery provenance. |

The preferred new media brief is small: one genuine prepared Belgian Chocolate drink image, one actual powder/scoop close-up, and two or three preparation stills. A short mixing/pouring clip is optional if it helps the sequence. No product video, 3D model, continuous turntable or unseen side/top/inside pack views were found locally. The proposed direction works with stills and accurate 2D views; 3D is not a prerequisite.

## Original review boundary and next stage

At the close of this study, the reference mix was selected. The five-scene structure, silver reading interval, shorter opening and media brief were proposed for discussion. No V4 source directory, dependency installation, image generation, live-store mutation or publication had been performed as part of the study.

The study recommended composing the desktop/phone opening and the product-to-flavour handoff after creation was requested, then verifying the factual chapter and complete page rhythm against this storyboard. Creation has since been requested; see the [V4 implementation record](../../v4/README.md) for its current status. New media and commerce data should follow their stated roles. Do not replace either with unsupported product claims or decorative placeholder sections.

Local content authorities consulted: [V3 design](../../v3/docs/DESIGN.md), [approved homepage copy](../../v3/shopify/docs/HOMEPAGE_COPY_2026_10_24.md), [retail product record](../../v3/shopify/product-content/belgian-chocolate/README.md), [flavour-art provenance](../../v3/shopify/docs/FLAVOUR_FLOW.md) and [USP evidence requirements](../trayn-launch-plan/TRAYN_USP_and_Differentiation.md).
