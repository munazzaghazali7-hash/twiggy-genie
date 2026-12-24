# Twiggy Genie — speed in soft focus

## Overview

A bright, low-density style for food ordering that people use in the real world. White, black and stepped grays give way to a flash of lemon or the cool blue of a cinematic scene. Regular grotesk type reads like speech, with small mono labels and oversized product photography or renders giving each chapter its own scale.

### Essentials

- Let the action be the opening headline: a single white capsule, 173px tall at desktop, floats at the center of a 480px full-bleed scene of pale lateral speed streaks.
- Change the tone, not the typography, mid-sentence: a short black assertion runs directly into a gray continuation at the same weight 400 and size, typically 42–48px, with a 14px uppercase mono cue above.
- Make proof read from across the room: set naked 120px figures on white, with 42px suffixes sharing their baseline and lowercase 18px captions underneath.
- Treat the product as a prop on a set: overlap and crop near-full-width close-ups at opposing angles, then reprise the product against a black stage. With no physical object, mount the product view on a simple dark beveled slab.
- Keep the page mostly black, white and gray; confine lemon to the small utility pill and one of the two broad closing tiles. Both 300px tiles put a tiny label at the top and a 36px arrow action at the bottom.
- Use two distinct scales of soft action: everyday conversion is a 44px filled or outlined pill, while the headline-sized utility capsule gets 65px of vertical padding.

## Colors

### Brand

| Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- |
| Lemon | `#fff066` | `--color-lemon` | surface, action | High-priority utility and the right closing tile. |
| Lilac silver | `#bfc0d2` | `--color-cover-lavender` | background | Backing color under the lateral speed scene. |

### Neutral

| Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- |
| Black | `#000000` | `--color-ink` | text, background, action | Primary text, filled pills and black product stage. |
| Outline on dark | `#333333` | `--color-dark-edge` | border | 20% white over black for inverse outline pills. |
| Grayed ink | `#595959` | `--color-muted-ink` | text | 45% black over white; extended sentence or lowercase metric caption, meeting WCAG AA for normal text on the specified pale surfaces. |
| Grayed white | `#999999` | `--color-muted-reverse` | text | 60% white over black; inverse continuation and secondary copy on dark media. |
| Outline on white | `#cccccc` | `--color-light-edge` | border | 20% black over white for outline pills; allow the edge to composite on other light fills. |
| Service ash | `#e1e1e1` | `--color-service-gray` | surface | First panel in the light service triptych. |
| Closing gray | `#e8e8e8` | `--color-tile-gray` | surface | Left tile of the paired closing links. |
| Service silver | `#ebebeb` | `--color-service-silver` | surface | Middle panel in the light service triptych. |
| Service mist | `#f5f5f5` | `--color-service-mist` | surface, action | Last panel in the light triptych; also the large standalone closing capsule. |
| White | `#ffffff` | `--color-white` | text, background, action | Main canvas, reverse text, hero capsule and inverse pills. |

### Page-type variants

| Only for | Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- | --- |
| pricing comparisons | Enterprise yellow | `#f8df00` | `--color-pricing-strong` | surface | Saturated right pricing panel. |
| pricing comparisons | Subscription yellow | `#fff8b2` | `--color-pricing-pale` | surface | Pale left pricing panel. |
| company service overviews | Light petrol | `#3a4d5a` | `--color-petrol-light` | surface | Last panel in the dark triptych. |
| company service overviews | Mid petrol | `#2b3d47` | `--color-petrol-mid` | surface | Middle panel in the dark triptych. |
| company service overviews | Deep petrol | `#1d2d35` | `--color-petrol-deep` | surface | First panel in the dark triptych. |
| company split chapters | Company orange | `#f47500` | `--color-company-link` | link | Inline arrow links in split text-and-media chapters. |
| customer case cards | Case red | `#e4111e` | `--color-case-red` | surface | Saturated red ground for white marks. |
| customer case cards | Case peach | `#f1c1b3` | `--color-case-peach` | surface | Peach ground for black marks. |
| customer case cards | Case pink | `#fbe1e6` | `--color-case-pink` | surface | Pale pink ground for black marks. |
| customer case cards | Case slate | `#202a36` | `--color-case-slate` | surface | Deep blue-gray ground for a white customer mark. |
| standalone reports | Report near-black | `#0a0a0a` | `--color-report-ink` | text, border, action | Type, section rules, form action and target block. |
| standalone reports | Report gray | `#6b6b6b` | `--color-report-secondary` | text | Units, labels, notes and secondary prose. |
| standalone reports | Report faint gray | `#9a9a9a` | `--color-report-faint` | text | Quiet masthead-style footer notes and metadata on the terminal dark year cell. |
| standalone reports | Report internal rule | `#d9d9d9` | `--color-report-rule` | border | Fine divisions within tables, metadata and form rows. |
| integration directories | Logo grid rule | `#f3f3f3` | `--color-logo-rule` | border | Hairlines separating white square logo cells. |
| standalone reports | Warm report paper | `#f4f4f2` | `--color-report-paper` | background, surface | Alternating editorial bands behind results and trajectory. |
| partner and company chapters | Chalk | `#f9f9f9` | `--color-chalk` | surface, background | The text half of a split chapter and the ground behind partner cases. |
| standalone reports | Favorable change green | `#1f6b3a` | `--color-report-green` | text | Small positive outcome deltas, including favorable decreases. |

## Typography

- **Unica77 LL TT** — Marketing headlines, prose, actions and numerals. A compact neo-grotesk with an even, upright texture; regular weight does nearly all the work. If unavailable, use **Inter**. Start at 400 and compare line breaks on long, tightly tracked statements. Font stack: "Unica77 LL TT", "Inter", system-ui, -apple-system, sans-serif.
- **Unica77 Mono** — Section cues, tile labels and editorial categories. Plain mechanical mono with lightly opened capitals. If unavailable, use **IBM Plex Mono**. Font stack: "Unica77 Mono", "IBM Plex Mono", system-ui, -apple-system, sans-serif.
- **Helvetica Neue** (only for standalone reports) — Editorial heads, explanatory text, units and data. Compact neo-grotesk, with much tighter leading and a medium weight for display. If unavailable, use **Inter**. Font stack: "Helvetica Neue", "Inter", Helvetica, Arial, sans-serif.
- **IBM Plex Mono** (only for standalone reports) — Numbered chapters, masthead, data annotations and form labels. Technical mono, set widely enough to read as metadata rather than body. Font stack: "IBM Plex Mono", ui-monospace, Menlo, monospace.

| Recipe | Font | Weight | Size | Line height | Tracking | Scales with viewport | Use |
| --- | --- | --- | --- | --- | --- | --- | --- |
| stat | Unica77 LL TT | 400 | 120px | 1.1 | -0.02em | fixed | The uninterrupted figure in a proof row. |
| wide-statement | Unica77 LL TT | 400 | 60px | 1.2 | -0.02em | fixed | Wide, high-impact text-only bridge; also a company proof introduction. |
| lead | Unica77 LL TT | 400 | 48px | 1.2 | -0.02em | fixed | Main promise and equally sized continuation in product or photo openings. |
| heading | Unica77 LL TT | 400 | 42px | 1.2 | -0.02em | fixed | Default chapter heading, also the small baseline suffix of a proof figure. |
| action-display | Unica77 LL TT | 400 | 36px | 1.2 | -0.02em | fixed | Monumental action label, closing-tile title and narrow inverse stage heading. |
| short-copy | Unica77 LL TT | 400 | 24px | 1.2 | normal | fixed | Service tile prose, small feature statements and news titles. |
| action | Unica77 LL TT | 400 | 18px | 1.2 | normal | fixed | Standard conversion pills, pricing checklist and selected inline links. |
| stat-caption | Unica77 LL TT | 400 | 18px | 1.2 | normal, lowercase | fixed | Unit meaning or qualification directly below the figure, in muted ink. |
| footer-link | Unica77 LL TT | 400 | 16px | 1.125 | normal | fixed | Marketing footer links and sign-off. |
| utility | Unica77 LL TT | 400 | 16px | 1.13 | normal | fixed | Small right-side pills in the marketing header. |
| nav-label | Unica77 LL TT | 400 | 14px | 1.29 | normal | fixed | Opening overlay navigation names and their short descriptors. |
| eyebrow | Unica77 Mono | 400 | 14px | 1.2 | 0.03em, uppercase | fixed | Category above the main statement or in the top-left corner of a tile. |

### Page-type variants

| Only for | Recipe | Font | Weight | Size | Line height | Tracking | Scales with viewport | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| standalone reports | report-display | Helvetica Neue | 500 | 104px | 0.92 | -0.04em | size clamp(40px, 8.2vw, 104px) | Multi-line editorial masthead. |
| standalone reports | report-stat | Helvetica Neue | 500 | 80px | 0.9 | -0.035em | fixed | Primary figures in the ruled results row. |
| standalone reports | report-year-value | Helvetica Neue | 500 | 52px | 0.92 | -0.03em | size clamp(28px, 4vw, 52px) | Year-strip figures and terminal goal statement. |
| standalone reports | report-heading | Helvetica Neue | 500 | 46px | 1.02 | -0.03em | size clamp(28px, 4vw, 46px) | Short, narrowly wrapped editorial chapter heads. |
| split chapters | chapter-copy | Unica77 LL TT | 400 | 28px | 1.2 | -0.01em | fixed | Long story text or short product description in a half-width panel. |
| standalone reports | report-lede | Helvetica Neue | 400 | 23px | 1.4 | -0.005em | size clamp(17px, 2.1vw, 23px) | Opening paragraph with muted continuation after a dash. |
| standalone reports | report-section-index | IBM Plex Mono | 400 | 11px | 1.5 | 0.18em, uppercase | fixed | Numbered chapter cue with leading solid dot. |
| standalone reports | report-metric-label | IBM Plex Mono | 400 | 11px | 1.5 | 0.15em, uppercase | fixed | Indented neither as a badge nor a legend: place immediately under the figure. |
| standalone reports | report-figure-caption | IBM Plex Mono | 400 | 11px | 1.5 | 0.13em, uppercase | fixed | Above-figure editorial legend with a dark Figure prefix and a muted technical description after a dash. |
| standalone reports | report-field-label | IBM Plex Mono | 400 | 10px | 1.5 | 0.14em, uppercase | fixed | Small uppercase field labels above the values in the boxed request form. |

Sizes are for a 1440px-wide desktop window. Recipes with a viewport formula grow and shrink with the window; use the formula (for example in `clamp()`), not the fixed pixel value.

**Notes:**

- Keep the emphasized section opener upright, even if it is semantically marked as emphasis. Mid-sentence shifts in color, not bolder cuts, carry the hierarchy.
- Marketing headline and numeral tracking is −0.02em; normal tracking takes over at 24px. Report display tightens both spacing and leading rather than inheriting the marketing proportions.

## Layout

**Density:** Airy at chapter scale, compact and tight inside a statement, a cluster of actions or a strip of metadata.

### Spacing

| Value | Use | Scales with viewport |
| --- | --- | --- |
| 9px | Arrow-to-label gap inside the monumental capsule. | fixed |
| 15px | Mono cue to heading or gap between paired sales actions. | fixed |
| 20px | Card gutters and space above the secondary service action. | fixed |
| 30px | Heading to action row or store badges. | fixed |
| 40px | Card insets and outer card-grid rail. | fixed |
| 80px | Main text rail, proof column gap and buffer around isolated closing actions. | fixed |
| 90px | Top and bottom of split-panel copy. | fixed |
| 100px | Marketing chapter breathing room above and below. | fixed |
| 96px | Standalone report band padding. | clamp(54px, 7vw, 96px) |
| 44px | Standalone report masthead to lede. | clamp(28px, 4vw, 44px) |

### Containers and grids

- **Marketing text rail**: max width 1440px · side padding 80px. Broad centered frame with left-aligned copy. Media and square panel bands run through both side rails to the edge.
- **Standard heading measure**: max width 850px. Restrict the ordinary product promise and continuation; the wide statement can use the entire text rail.
- **Proof grid**: 4 columns · gap 80px · side padding 80px. Four bare left-aligned figures, with baseline suffixes and no column backgrounds.
- **Card rail**: 3 columns · gap 20px · side padding 40px. Portrait editorial cards in a clipped horizontal track; same rail sets the static case grid. Two-up cards use the same gap and inset.
- **Edge-to-edge triptych**: 3 columns · gap 0px. Three square-corner panels with no separating space.
- **Split chapter** (only for partner and company chapters): 2 columns · gap 0px. Two equal full-bleed halves, with alternating text and media.
- **Logo matrix** (only for integration directories): 6 columns · gap 0px. Square cells with centered marks and edge-to-edge grid lines.
- **Report measure** (only for standalone reports): max width 1200px · side padding 64px. 1200px wrap including padding, with 1072px of inner editorial width. Let the chart break beyond that width to the outer band.

## Corner radius

| Only for | Element | Radius |
| --- | --- | --- |
|  | Monumental capsule | 140px |
|  | Standard pill | 180px |
|  | Header utility pill | 160px |
|  | Media and closing tiles | 20px |
| pricing comparisons | Pricing panel | 40px |
| standalone reports | Report header pill | 9999px (pill) |

## Surfaces and depth

### Surfaces

#### White canvas · level 0

**Use:** Default marketing ground.

**CSS:** `background: #ffffff; color: #000000`

**Observed:** Section boundaries are mostly changes of scale, fill or media, not divider rules.

**Transfer:** Keep surrounding text bands plain so a single picture or color block changes the pace.

#### Speed stage · level 1

**Use:** Shallow media opener.

**CSS:** `background: #bfc0d2; overflow: hidden`

**Observed:** Pale cold color beneath a full-width, clipped media layer.

**Transfer:** Build the moving or still image with the Lateral speed bands recipe.

#### Black screen stage · level 1

**Use:** Late-page product showcase.

**CSS:** `background: #000000; color: #ffffff; overflow: hidden; box-shadow: none`

**Observed:** An unbroken dark field, not a raised product card.

**Transfer:** Reserve as a single deliberate inversion; preserve a readable clear field above the device.

#### Neutral service panels · level 1

**Use:** Adjacent capability synopsis tiles.

**CSS:** `background: #e1e1e1; border-radius: 0px; padding: 80px`

**Observed:** Progress from Service ash through Service silver to Service mist. The company variant reverses the ink and uses the three petrol fills.

**Transfer:** Use broad slabs with measured tonal steps, not independent floating boxes.

#### Chalk split · level 1

**Only for:** partner and company chapters

**Use:** Quiet text ground opposite a full-height picture.

**CSS:** `background: #f9f9f9; padding: 90px 80px`

**Observed:** Top-left text; the visual seam is a hard edge, with no gutter.

**Transfer:** Let an unequal copy load determine the taller panel, then match both heights.

#### Report wash · level 1

**Only for:** standalone reports

**Use:** Alternating editorial chapter bands.

**CSS:** `background: #f4f4f2; border-top: 1px solid #0a0a0a`

**Observed:** White commitment and request sections alternate with washed results and trajectory; a white figure with near-black top and bottom rules cuts across the wash.

**Transfer:** Keep structural rules dark; keep internal data and field divisions lighter.

#### Report sticky strip · level 2

**Only for:** standalone reports

**Use:** Persistent index and request link.

**CSS:** `background: rgba(255, 255, 255, 0.86); backdrop-filter: saturate(1.5) blur(10px); border-bottom: 1px solid #0a0a0a; position: sticky; top: 0px`

**Observed:** 65px strip with compact wordmark and report label left, index in the middle, and small black request pill right.

**Transfer:** Make this an editorial index independent of the larger marketing menu.

## Components

### Overlay navigation

**Use:** Main marketing wayfinding over leading imagery.

**CSS:** `padding: 20px 80px; display: flex; justify-content: space-between`

**Text style:** `nav-label` — Unica77 LL TT 400 · 14px/1.29

**Observed:** Large white wordmark left, five icon-and-two-line destinations in the middle, paired utilities at right. On scrolling, the visual form becomes a slim white strip of about 51px with a smaller black mark, smaller black icons, and the second lines gone.

**Transfer:** Give each destination a short explanatory second line only in the expanded header.

### Utility pill

**Use:** Short persistent utility link; yellow marks the priority one.

**CSS:** `background: #fff066; color: #000000; border-radius: 160px; padding: 7px 16px; height: 32px; box-sizing: border-box`

**Text style:** `utility` — Unica77 LL TT 400 · 16px/1.13

**Observed:** The adjacent lower-priority pill is white over the opening image and black with white text in the compact header.

**States:** Declared: hover background-color rgba(255,240,102,0.85).

### Monumental capsule

**Use:** Headline-sized main action over opening media.

**CSS:** `display: flex; align-items: center; justify-content: center; gap: 9px; padding: 65px 90px; background: #ffffff; color: #000000; border-radius: 140px`

**Text style:** `action-display` — Unica77 LL TT 400 · 36px/1.2 · tracking -0.02em

**Observed:** Only the centered label and right arrow. In a standalone closing placement, swap white for Service mist and center on white.

**States:** Declared: hover background-color #fafafa in the opener; #f0f0f0 on the gray closing version.

### Filled pill

**Use:** Standard primary conversion.

**CSS:** `background: #000000; color: #ffffff; border-radius: 180px; padding: 10px 20px`

**Text style:** `action` — Unica77 LL TT 400 · 18px/1.2

**Observed:** Short centered text without an arrow; invert fill and ink against dark or photographic surroundings.

**States:** Declared: hover background-color rgba(0,0,0,0.85); inverse rgba(255,255,255,0.85).

### Outline pill

**Use:** Secondary action or repeated link to details.

**CSS:** `background: transparent; color: #000000; border: 1px solid rgba(0,0,0,0.2); border-radius: 180px; padding: 10px 20px`

**Text style:** `action` — Unica77 LL TT 400 · 18px/1.2

**Observed:** Align to the solid pill when paired; over dark media reverse the ink and use a 20% white border.

**States:** Declared: hover border strength increases from 20% to 40% black or white, according to theme.

### Photo story card

**Use:** Browse editorial stories from a horizontal rail.

**CSS:** `background: #000000; color: #ffffff; width: 440px; height: 540px; box-sizing: border-box; padding: 40px; border-radius: 20px; overflow: hidden`

**Text style:** `short-copy` — Unica77 LL TT 400 · 24px/1.2

**Observed:** Edge-to-edge image and subtle darkening under white type. Put the eyebrow at top-left and story title at bottom-left. Above the rail, put a plain 24px section title and mono index link at left, paired arrows at right; adjacent slides peek in at the edges.

### Closing link tile

**Use:** Broad utility destination just above the sign-off.

**CSS:** `background: #e8e8e8; color: #000000; border-radius: 20px; height: 300px; padding: 40px; box-sizing: border-box; display: flex; flex-direction: column; justify-content: space-between`

**Text style:** `action-display` — Unica77 LL TT 400 · 36px/1.2 · tracking -0.02em

**Observed:** Whole tile is clickable; eyebrow top-left, name and arrow bottom-left, nothing in the middle. Pair the gray left tile with a lemon right tile.

**States:** Declared: hover background-color #eaeaea on gray; #fff275 on lemon.

### Footer link strip

**Use:** Marketing sign-off and utility links.

**CSS:** `padding: 30px 80px; color: #000000`

**Text style:** `footer-link` — Unica77 LL TT 400 · 16px/1.125

**Observed:** Tiny wordmark and copyright at left, one centered line of plain links with 20px gaps, and language selector at the far right.

**States:** Declared: hover link opacity 0.8.

### Case face

**Only for:** customer case grids

**Use:** Brand-led proof tile with a second face for the story.

**CSS:** `background: #202a36; border-radius: 20px; width: 440px; height: 540px; overflow: hidden`

**Text style:** `eyebrow` — Unica77 Mono 400 · 14px/1.2 · tracking 0.03em · uppercase

**Observed:** Centered customer mark; top-left cue inset by 40px. Alternate solid color and corresponding white or black marks. The paired reverse face carries a label and a short story.

**Transfer:** Choose case fills from the actual identity of each subject; keep the same architecture across the grid.

### Pricing panel

**Only for:** pricing comparisons

**Use:** Side-by-side business plans.

**CSS:** `background: #fff8b2; border-radius: 40px; padding: 60px 40px 40px; display: flex; flex-direction: column`

**Text style:** `action-display` — Unica77 LL TT 400 · 36px/1.2 · tracking -0.02em

**Observed:** Lead with a plan name flowing into muted description, then Filled pill on both versions. A short introduction leads into evenly spaced circular checkmarks and an 18px list. Push the muted qualification to the bottom of both panels. Enterprise version uses stronger yellow.

### Report metric cell

**Only for:** standalone reports

**Use:** Headline data in a ruled strip.

**CSS:** `border-right: 1px solid #d9d9d9; padding: 40px 32px 40px 0px`

**Text style:** `report-stat` — Helvetica Neue 500 · 80px/0.9 · tracking -0.035em

**Observed:** Baseline-align the gray 27.2px unit, then put the metric label 18px below the figures and a small arrow delta beneath. Use the padding shown for the first cell; subsequent cells inset their left edges. Black upper and lower rules enclose the whole row, not separate boxes.

### Report request form

**Only for:** standalone reports

**Use:** Publication request alongside editorial copy.

**CSS:** `background: #ffffff; border: 1px solid #0a0a0a; display: flex; flex-direction: column`

**Text style:** `report-field-label` — IBM Plex Mono 400 · 10px/1.5 · tracking 0.14em · uppercase

**Observed:** Four stacked fields, including a role selector, in square-edged rows with light bottom rules and 16px by 18px insets. Put labels above values, then privacy text and a flush near-black submit strip with 18px padding and centered uppercase IBM Plex Mono at 12px, weight 400, normal leading and 0.16em tracking.

**States:** Declared: hover submit background #262626.

## Imagery and graphics

### Lateral speed bands

**Use:** Signature motion-as-material opening.

**Observed:** Silver-lilac, chalk and weak lemon streaks stretch past both edges at a slight rise to the right. A dark delivery-rider fragment low on the right is tiny against the ribbons and partially occluded by a pale foreground stripe. The pill sits sharply in front of everything.

**Transfer:** Use a short loop, still or constructed image suggesting travel past the camera. Preserve the relative scale: the scene supplies energy, not a giant object competing with the action.

**Build:** Clip a 480px-high stage. On the lilac silver backing, rotate an inset oversize layer by −5deg; stack broad silver-gray and milky white bands, about 20–90px high, with occasional rgba(255,240,102,0.3) and cool violet haze. Blur alternating ribbons by about 2–8px, with a few thin sharp edges. Set a small dark delivery-rider silhouette in the lower right and overlap its bottom with a bright translucent strip. Keep the pill and navigation outside that blur.

### Product hardware close-up

**Use:** Primary visual payoff and inverse reprise.

**Observed:** Two enlarged phones sweep in from below on white, overlaid at different diagonals; smoked metallic edges frame a mostly black rear screen and a pale front screen. The later black scene isolates a huge oblique tablet, with silver edge highlights and the object cut by the stage edge.

**Transfer:** Shoot or render a close rather than a whole-product lineup. For software, wrap one useful screen in a slim dark shell, then add a second overlapping form on the light stage.

**Build:** Minimum version: compose two large rounded charcoal rectangles with a narrow gray bevel and a small inset screen, rotate roughly −30deg and 15deg, and overlap them at the lower edge of a white viewport-width stage. On black use one dark screen tilted about −18deg, lit by a fine silver edge, at roughly stage width.

### Editorial photo rail

**Use:** Image-led stories and announcements.

**Observed:** Alternate an overhead action scene, a handheld product close-up and a studio object at middle distance. Mostly cool or neutral color and restrained exposure; subjects reach the card edges and the corners clip the media.

**Transfer:** Use evidence of use in distinctly different framings rather than matching stock portraits. Use a local dark scrim below bottom type where needed.

### Snow and sky chapter plates

**Only for:** business partner pages

**Use:** Hero and alternating feature half-panels.

**Observed:** The opening object sits low in snowy terrain under a broad clear cyan-blue sky; the white text stands in that upper sky. Half-panel plates vary from dark stormy cloud to open turquoise to white drifts, with large white lockups centered.

**Transfer:** Choose an environment that belongs to the product. Keep consistent cool diffuse light and vary the weather or distance of each plate.

**Build:** For a nonphotographic plate, layer a deep blue-to-pale cyan gradient with broad white radial shapes at low opacity and 30–60px blur for cloud. Where a horizon is needed, layer two near-white irregular SVG paths in the lower third, shade their faces blue-gray, and sit a small dark silhouette behind the foremost path.

### Modular sculpture and portrait

**Only for:** company storytelling

**Use:** Scale image in the opening and documentary proof in the story.

**Observed:** Blocky relief made of stacked pale cardboard parcels with blue tape, dark faces and a cold petrol studio gradient. It rises from below and takes most of the width. An adjacent story chapter instead uses a full-height grayscale office portrait; the conversion scene reuses studio materials with a vehicle and fades to dark under the copy.

**Transfer:** Make a recognizable physical form out of repeated units of work, then contrast it with an unvarnished environmental portrait.

**Build:** Approximate the sculpture with several hundred small rectangular SVG faces grouped as three extruded masses on a dark teal-to-steel gradient. Use pale top faces, shadowed fronts and occasional saturated blue seams. Keep the upper-left background clear for copy and clip the base at the fold.

### Ruled editorial figure

**Only for:** standalone reports

**Use:** A chart as a full-width printed plate.

**Observed:** White sheet between black rules; above the graph, the tracked caption and fine-print legend. Black connected data points and a dashed future path sit against a quiet light-gray volume area and pale grid.

**Transfer:** Use restrained grayscale and mark the difference between verified and projected values by line style; keep units visible and the annotations outside busy plot regions.

**Build:** Compose an SVG with hairline grid rules, a shallow gray area at low opacity, a solid black segment with filled circular markers, and a thinner dashed extension after the last verified point. Place the uppercase mono caption and compact legend in HTML above the SVG.

### Icons

**Observed:** Solid monochrome 30px tiles with simple cut-out pictograms in expanded navigation; the compact bar reduces the tiles. Large forward actions use a simple horizontal right arrow, with 28×36px and 20×36px SVG boxes; previous/next arrows stay unboxed. The language control has a small downward mark.

**Transfer:** Use one filled square pictogram per destination, reserve plain arrows for action or travel, and let icon color follow the surrounding type.

## Section recipes

How recurring sections are built.

### First screen: Action over speed

**Observed:** At 1440px, the first 480px is full-bleed Speed stage: backing, lateral ribbons and low-right object fragment, then the sharp white Monumental capsule centered slightly below the vertical middle. The capsule is about 515×173px, just over a third of the width; its 36px label and arrow are the only headline in the band. Overlay navigation is topmost. At the hard seam, the White canvas starts its promise 80px in and 80px down: Eyebrow, then the 48px Lead in black and muted ink on an 850px measure, then two paired account pills (Sign up, Log in) 30px below. By 900px both this promise and its actions are visible, with only the top edge of the diagonal product close-up appearing at the very bottom; most of the object, proof and later calls sit below.

**Transfer:** Give a different product one immediate task, and make its capsule the focal point before introducing the promise. Make a still version of Lateral speed bands if no video exists, and use a staged product view rather than a stock hero. Business and company openings instead sustain a 1200px scene with a white two-tone 48px statement starting about 226px down, an action pair for business or a number-led statement without an action for company. Standalone reports use an editorial masthead instead of media.

**Avoid:** Do not turn the 480px opener into a fullscreen centered slogan with a tiny button below, or place the white capsule over the clean white product stage.

**Text style:** `action-display` — Unica77 LL TT 400 · 36px/1.2 · tracking -0.02em

### Two-tone statement

**Observed:** A 14px mono eyebrow sits 15px above a left-aligned statement, usually at Heading or Lead. A short full-ink sentence hands off at the period to 40% black, or on dark to 60% white, at the very same size. Set a Filled pill and Outline pill 30px below if the block needs actions. In a broad sales bridge the type steps to Wide-statement, taking up most of the rail and leaving a deep clear band underneath.

**Transfer:** Write the short claim and its explanation as a single typographic run. Wrap them together or start a fresh line at the sentence break; keep the hierarchy in tone rather than in size.

**Text style:** `heading` — Unica77 LL TT 400 · 42px/1.2 · tracking -0.02em

### Unboxed proof row

**Observed:** Under a Two-tone statement on white, place four figures with 80px column gaps. Keep units and signs deliberate: plus sign in the large figure, suffix on its baseline in Heading size, then a muted lowercase Stat-caption.

**Transfer:** Use a small set of real figures; show the unit, what was measured and any necessary qualification. For nonnumeric proof, use short verified designations with a smaller qualifier in the same hierarchy, not badges.

**Text style:** `stat` — Unica77 LL TT 400 · 120px/1.1 · tracking -0.02em

### Capability triptych

**Observed:** On Neutral service panels, set the short product mark high, then anchor compact 24px two-tone sentences and Outline pills toward the bottom. Three 480×570px panels touch at their square edges. The dark company variant uses the petrol progression and inverse actions.

**Transfer:** Repeat the identifying mark or product name at the same height and let the copy form a single baseline group rather than filling the middle of the slabs.

**Text style:** `short-copy` — Unica77 LL TT 400 · 24px/1.2

### Black product reveal

**Observed:** Black screen stage, 1440px tall at desktop. A roughly 680px-wide left-aligned text column sits near the horizontal center with 100px above it; the inverse statement and two inverse pills live there. Beneath, the nearly edge-to-edge tablet takes over and its lower edge is clipped. A short white buffer breaks before the closing tiles.

**Transfer:** Use the black chapter as the most focused product look, and tune the device overlap so the picture and copy share a stage but never collide.

**Text style:** `action-display` — Unica77 LL TT 400 · 36px/1.2 · tracking -0.02em

### Utility close

**Observed:** Two Closing link tiles span the Card rail with a gray-left/lemon-right split, followed immediately by Footer link strip. Business conversion closes instead with an isolated gray Monumental capsule and 80px before the link strip; the company arc uses that capsule as an extra call before the paired tiles.

**Transfer:** Choose two next tasks with distinct intents and keep the only full lemon fill here on a default page. On a dedicated conversion ending, give one task the entire white field instead.

**Text style:** `action-display` — Unica77 LL TT 400 · 36px/1.2 · tracking -0.02em

### Alternating halves

**Only for:** partner and company chapters

**Observed:** Equal-width Chalk split and flush cover image, around 885px tall for a product chapter. Text is high with a 20px interval between eyebrow and 28px copy; the image carries the visual center. Alternate left-right across chapters. A story uses a longer text half and monochrome portrait; an orange arrow link appears on company product chapters.

**Transfer:** With minimal copy keep the panel deliberately sparse, and put the information-bearing subject or product name into the other half.

**Text style:** `chapter-copy` — Unica77 LL TT 400 · 28px/1.2 · tracking -0.01em

### Report folio and ruled proof

**Only for:** standalone reports

**Observed:** Start under Report sticky strip with a three-part metadata row and horizontal rule, then a tightly led multi-line Report-display and narrow lede. Subsequent bands use a numbered mono cue with 6px dot, compact head on the left and right-aligned date or method metadata. Use a three-cell Report metric row, a square outline for a commitment, and the Ruled editorial figure, then a four-cell year strip whose final goal cell alone turns near-black.

**Transfer:** Treat the page as a numbered, typeset report; keep measure, figure annotation and source period visible instead of adding campaign imagery.

**Text style:** `report-display` — Helvetica Neue 500 · 104px/0.92 · tracking -0.04em

### Report request and colophon

**Only for:** standalone reports

**Observed:** On white with a black top rule and 96px padding, put Report-heading, short explanation and period/format metadata at left, Report request form at right; the two columns are separated by 57.6px. Below another dark rule, the footer places a wordmark and issue metadata opposite three utility columns, then a fine gray rule and three muted mono sign-off fragments.

**Transfer:** Make the request the last substantial task. Let the colophon act as an index and publication record rather than a second sales block.

**Text style:** `report-heading` — Helvetica Neue 500 · 46px/1.02 · tracking -0.03em

## Page flow

**Storyline:** Immediate task or promise → product or context in a large scene → a distinct form of proof → deeper capabilities or explanation → next action → restrained sign-off.

### Consumer utility and product introduction

1. **Immediate task** — Shallow atmospheric strip with a centered headline-sized capsule.
2. **Product demonstration** — Two-tone promise, account actions and diagonal hardware close-up.
3. **Quantified proof** — Unboxed four-figure row.
4. **Capability overview** — Edge-to-edge gray service slabs.
5. **Editorial proof** — Horizontal photo-story rail.
6. **Conversion bridge** — Wide statement with paired pills and extra white field underneath.
7. **Deeper product demonstration** — Black stage with narrow inverse statement and full-width diagonal tablet.
8. **Closing action** — Gray and lemon utility tiles, then one-line footer.

**Transfer:** Use this as the visual default for a service landing page with a repeatable user task; change the order to suit what a new reader already knows.

### Partner acquisition and buying guidance

1. **Promise** — White two-tone hero over environmental media with paired pills.
2. **Positioning and social proof** — Three plain claims lead into a chalk field of colorful, logo-led case cards.
3. **Capability chapters** — Unboxed feature grid, then alternating sky plates and sparse text halves.
4. **Product demonstration** — Large tool screen at right, with stacked use cases at left.
5. **Compatibility** — Intro statement above a faintly ruled monochrome logo matrix.
6. **Buying guidance** — Two yellow pricing panels with the same black action.
7. **Closing call** — Single gray capsule on white, then slim footer with no utility tiles.

**Transfer:** Separate partner identity color from your own brand accent and make the final lead action visually larger, not louder.

### Company scale, origins and invitation

1. **Scale hook** — Number-led white statement above a sculptural mass on a cool dark set.
2. **Proof and origin** — Baseline numeral row, then a half-panel story against a grayscale portrait.
3. **Capability overview** — Dark petrol triptych followed by two alternating product splits.
4. **Invitation** — Full-width studio image fading to dark behind inverse copy and actions.
5. **Identity and closing call** — Plain three-column statements, isolated gray capsule, then the standard two tiles and compact footer.

**Transfer:** Establish tangible scale before telling the story, and distinguish an organizational invitation from everyday product utilities.

### Standalone publication with data and access request

1. **Issue introduction** — Sticky index, volume metadata and a tightly wrapped typographic masthead.
2. **Quantified proof** — Warm paper results band with three ruled data cells and a qualifying note.
3. **Commitment** — White chapter with one thin-outlined declaration panel.
4. **Method and trajectory** — Warm chapter with full-width ruled figure and a chronological actuals-to-target strip.
5. **Closing request** — Left narrative and metadata beside a square form ending in a black submit strip.
6. **Colophon** — Publication information, index, utility and contact links, plus a ruled three-part metadata line.

**Transfer:** Make scope and measurement boundaries legible, then separate the download request from the evidentiary chapters.

## Writing

Matter-of-fact but forward-moving: make a short, assured claim, then explain what it means in practice. Reports use the same directness but qualify period, scope and method.

**Do not copy:** Use your own identity, imagery and words; do not reuse another brand's wordmark, customer identities, operational claims, metrics, commitments or headline wording as your own. The examples below show the pattern only.

- **Addressing the reader:** Use you and your for tasks and outcomes, we for responsibility and company ability. In a report, name the measured subject and the period rather than leaning on we.
- **Rhythm:** Short declarative opening, then a longer continuation that still sounds spoken. Sentence case and a period for claims; compact verbs and no terminal punctuation for action labels.

| Role | Pattern | Typical length | Examples of the pattern |
| --- | --- | --- | --- |
| Opening utility | Verb plus familiar object; name the task directly. | 2–4 words | “Order with Genie” |
| Promise | A short assertion with a clean pause; follow with a concrete explanation. | 4–8 words before the pause | “You ask, Genie finds it.”<br>“Dinner, said in one sentence.” |
| Support | Explain what the reader can do, with a tangible object and result. | One sentence | “Say what you want, check your cart, and confirm when it looks right.” |
| Metric caption | Name the measurement rather than adding a sales claim. | 2–5 words, longer when a qualifier is necessary | “restaurants across six cities” |
| Report heading | State a comparative result plainly; give dates and method their own line. | 3–8 words | “Every sample intent, checked for violations.” |

**Words and phrasing to use:** track; see; in one place; built around; and counting; verified; on request

**Avoid:** revolutionary; synergy; best-in-class without a measure; discover more today!

**Rules:**

- Lead with the action verb for things the reader can do now, not a slogan disguised as a button.
- Put the full stop before the change of tone, and make the continuation explain the opening rather than restating it.
- In proof, use the actual unit and a direct lowercase caption; include the method next to any number that needs it.
- In an editorial report, use middle dots for metadata and an em dash to separate the measured topic from a qualifier.

## Do's and Don'ts

### Do

- Use a 480px scene and a 173px capsule to make the first task obvious without a separate headline in the media.
- Use 14px mono at 0.03em for marketing cues, with the left edge aligned to the statement.
- Give ordinary actions 10px by 20px padding and a 180px radius; use the smaller 160px utility radius in the header.
- Allow a 60px statement to use the full 1280px inner rail before an inversion.
- Keep the bare figure and its 42px suffix on one baseline, with the caption directly below.
- Clip story pictures at 20px corners with a 40px inset for the overlay type.
- Give the two 300px closing destinations the same geometry even though only one is lemon.
- Keep report dividers at 1px and the form fields square to maintain the printed-page feel.

### Don't

- Do not bold the first half of a 42px or 48px two-tone heading to manufacture hierarchy.
- Do not spread the lemon across normal feature bands or make each ordinary conversion pill yellow.
- Do not add floating shadows to the black tablet scene or outline the product as a website card.
- Do not turn 120px metrics into four separate framed charts or round the adjacent triptych.
- Do not center the copy inside both 885px chapter halves; the visual centers, but the copy starts high and left.
- Do not use the 40px pricing radius on standard photo or closing tiles.
- Do not carry the opening navigation's two-line labels into the slim white strip.
- Do not put a rounded marketing pill inside the report form where a flush black submit strip belongs.

## Motion and responsive

### Motion

**Observed:**

- Standard pill color, fill and edge transitions are 0.15s cubic-bezier(0.215, 0.61, 0.355, 1); footer link opacity uses the same timing.
- Story card opacity transition is 0.2s ease-out. Closing link tiles declare transform and background-color at 0.15s with the standard marketing curve.
- Marketing styles declare slide-in, reveal and reveal-button keyframes.

**Transfer:**

- Keep the speed impression behind the capsule, not in moving words. A still with directional streaks preserves the composition without animation.
- Treat the compact navigation as a separate settled composition; keep its utility pill in the same right-side position.

**Unknown:**

- Opening loop duration, scroll thresholds, case flip trigger details and full choreography are not established.

### Responsive

**Observed:**

- Marketing styles have breakpoints at 720px and 721px; desktop root sizing is 1.11111vw for rem-based values. The report uses breakpoints at 680px, 760px, 860px and 880px with clamped headline values.

**Transfer:**

- On narrow screens keep the shallow media strip and the headline-sized capsule distinct from the main promise. Reduce the capsule's horizontal padding to keep its verb and arrow on one line.
- As design guidance, stack the two closing tiles and alternate media and copy in reading order; use two proof columns if the values fit, keeping suffixes attached.
- Keep report tables and form reading order legible rather than shrinking metadata or compressing the columns to fit.

**Unknown:**

- Exact narrow-screen navigation, media crops and layout reflow are not established.

## How to use this guide

1. Start from the Essentials and the first-screen recipe; where the guide offers variants, use the default named for a new marketing page.
2. Plan the page before building: map your content onto the section recipes and page flow, then check the plan against the Do's and Don'ts.
3. Build with the tokens and component specs; recreate signature graphics with their build recipes instead of generic decoration, and use the named font substitutes if a font is unavailable.
4. Render the page at desktop and mobile widths, compare it with the Essentials and the Don'ts, and fix the differences before you finish.

## Twiggy Genie screens

How the backend maps onto the components above. No new colors, type or radii.

| Screen or state | Data | Component |
| --- | --- | --- |
| Landing opener | None | Speed stage with Monumental capsule “Order with Genie” |
| Sign up and profile | Email, password, address, city, diet, allergens, default budget | White canvas, Filled pill to save |
| Chat | Streaming messages | White canvas; messages in `action` style |
| Tool trace | Tool name and result summary | `eyebrow` for the tool name, muted ink for the summary |
| Cart panel | Items, quantity, price, total, ETA | Chalk split; square edges |
| Order preview | Confirmation: items, total, address | Cart panel with Filled pill “Confirm order” and Outline pill “Edit cart” |
| Above ₹2,000 | High-value flag | Two-tone statement restating the total, then a second Filled pill |
| Warnings and refusals | Over budget, allergen, diet, closed | Two-tone statement in ink and muted ink; no new alert color |
| Order status | Placed, Accepted, Preparing, Out for delivery, Delivered, Cancelled | `eyebrow` label with `short-copy` status |


## Implementation rationale

Inter remains the fallback for Unica77 so the same compact grotesk character survives when the licensed face is unavailable. IBM Plex Mono distinguishes machine-facing labels and traces from conversational copy. The blurred speed ribbons suggest lateral movement while staying behind the hero action. Arrows appear only where the destination or next action benefits from a directional cue.

## Genie motion

Keep motion on transform and opacity. The opener's speed bands drift slowly behind the capsule; landing sections reveal once as they enter view. The hero device types and clears its sample request in a quiet loop. Genie messages and tool traces enter with a short upward fade; cart rows enter and leave with the same restrained movement, and the total counts to its new value. Order progress advances as the status changes. Use the existing easing tokens where available, keep movement small, and honor `prefers-reduced-motion` by removing movement and loops.
