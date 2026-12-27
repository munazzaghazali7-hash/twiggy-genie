# Twiggy Genie — instruments on paper

## Overview

A warm, light technical editorial style for products that need to demonstrate what they do before asking for trust. Tightly set grotesk headlines and occasional mono readouts sit on ivory and oat, with wine accents and an espresso finish. The page breathes between sections, but the demonstrations, comparisons and diagrams have the compact detail of an instrument panel.

### Essentials

- Set the promise like a tightly locked two-line print headline: 87.8px at desktop, weight 500, 0.96 line height and −0.05em tracking. Use the same dark brown across the whole sentence; the emphasis comes from the line break, not a second color.
- The first screen pairs a proposition with a working object: two 604px columns with a 24px seam at 1440px. Give the object a recessed oat stage and overlapping cream specimen cards. For Twiggy the object is a real Genie exchange: a sample request, its tool-call readout and the order preview, stacked on the specimen card in place of the cloudy disc and play control.
- Conversion controls look like small printed labels: 46px tall with 4px corners, wine fill on the primary and a transparent hairline on the neighbor. Reserve circles for playback, not conversion.
- Color comes in concentrated exhibits, not in the layout chrome: let ivory and oat occupy most of the scroll; concentrate wine, olive and plum in the demo fan or proof covers, with 1px rules defining the surrounding quiet space.
- Give proof a typographic centerpiece: use a 63.4px figure in a ruled tile or an 86.4px vermilion figure beside a quote. Pair it with a short interpretation and attribution; if there are no outcome numbers yet, elevate a verifiable specification or tested limit instead.
- End the argument at a bigger scale than it began: a 100.8px centered closing line above five fine parallel tracks that bend upward across the full width. The tracks work as plain SVG without any custom media; espresso below makes a hard stop.

## Colors

### Brand

| Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- |
| Wine | `#6c2a2d` | `--color-wine` | action, surface | Primary conversion control and selected media covers. |
| Berry focus | `#a6303f` | `--color-focus` | border | Keyboard ring on light paper. |
| Deep wine | `#4a1419` | `--color-deep-wine` | action, surface | Primary hover and monumental credential cover. |
| Espresso | `#241210` | `--color-espresso` | background, surface | Dark footer and code panel. |
| Ivory paper | `#f9f7f0` | `--color-paper` | background, surface, text | Default canvas, pale proof tiles, play discs, reverse button text. |

### Accent

| Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- |
| Vermilion | `#e2553a` | `--color-signal-red` | text, accent | Single headline metric or small category mark. |
| Plum | `#35264f` | `--color-plum` | surface | One dark backing in the sample fan. |
| Olive | `#4f533e` | `--color-olive` | surface | Counterpoint to wine on the demo covers. |

### Neutral

| Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- |
| Coffee ink | `#221512` | `--color-ink` | text, border, link | Default headings, link strokes and strong dividers. |
| Soft coffee | `#5a504c` | `--color-ink-muted` | text | Supporting text: 74% coffee ink over ivory; use the alpha recipe to follow changes of paper. |
| Panel outline | `#cac5bf` | `--color-panel-rule` | border | 22% coffee ink over ivory; outlines and shared cell seams. |
| Paper seam | `#dfdcd5` | `--color-paper-rule` | border | 12% coffee ink over ivory; thin band and row separators. |
| Parchment | `#f3ebdc` | `--color-parchment` | background, surface | Testimonial band and warm backing for product diagrams. |
| Oat paper | `#f3f0e6` | `--color-oat` | background, surface | Stage well, alternating evidence bands and panel bases. |
| Warm reverse ink | `#f6f3e8` | `--color-reverse-ink` | text | Text on wine and espresso; reduce to 78% for secondary lines and 64% for marginal text. |
| Closing cream | `#f9f3e5` | `--color-cream` | background | Warmer full-width closing canvas. |
| Fog | `#f6f6f1` | `--color-fog` | surface, background | Specimen card face; also broad alternating bands and pale sitemap in the white editorial variants. |
| White | `#ffffff` | `--color-white` | background, surface | White editorial canvas and catalog cards; also the play disc in the specimen card. |

### Page-type variants

| Only for | Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- | --- |
| white editorial pages | Amber | `#f9a900` | `--color-amber` | action | Compact header conversion button and white solution-page closing action. |
| product walkthroughs and solution index metrics | Burnt orange | `#d8441f` | `--color-burnt-orange` | text, background, border | Chapter counters, diagram markers and one inverted full-width improvement chapter. |
| product walkthrough demonstrations | Dossier blue | `#669bbc` | `--color-blue-stage` | surface | Grained backing of the phone exhibit, not the color of the page itself. |
| product walkthrough openings | Petrol navy | `#003049` | `--color-navy` | text, action | Headline and actions over the illustrated horizon. |
| product walkthrough openings | Dusk cream | `#f4edda` | `--color-sky` | background | Upper field behind the technical landscape. |
| white editorial pages | Charcoal | `#151515` | `--color-charcoal` | text, action, border | Black text and neutral filled actions outside the warm theme. |
| white editorial pages | Editorial gray | `#737373` | `--color-charcoal-muted` | text | 60% charcoal over white for supporting copy. |
| white editorial pages and specimen card edges | Editorial outline | `#d0d0d0` | `--color-charcoal-rule` | border | 20% charcoal over white around panels and rows. |
| solution pages | Tile seam | `#e5e4dc` | `--color-tile-seam` | border | Internal divisions of logo and badge trays. |

## Typography

- **soehne** — Display, prose, navigation and compact controls. A compact neo-grotesk with steady x-height, blunt forms and little flourish; the dark display feel comes as much from tracking as from weight. If unavailable, use **Inter**. Use weights 300–800 and preserve tight display tracking; adjust wraps to keep phrases intact. Font stack: "soehne", "soehne Fallback", soehneAux, "soehneAux Fallback", Söhne, Inter, system-ui, -apple-system, sans-serif.
- **v7Mono** (only for media and technical readouts) — Timing, comparison readouts and endpoint metadata. Crisp, even-width readout with tabular rhythm. If unavailable, use **IBM Plex Mono**. Font stack: "v7Mono", "IBM Plex Mono", "v7Mono Fallback", ui-monospace, SFMono-Regular, Menlo, monospace.
- **SF Mono** (only for developer exhibits) — Code specimen and its line numbers. Compact fixed-width coding face. If unavailable, use **JetBrains Mono**. Font stack: "SF Mono", "Fira Code", "JetBrains Mono", monospace.

| Recipe | Font | Weight | Size | Line height | Tracking | Scales with viewport | Use |
| --- | --- | --- | --- | --- | --- | --- | --- |
| closing-display | soehne | 500 | 100.8px | 0.96 | -0.05em | size clamp(50px, 7vw, 104px) | Centered final promise, larger than the opener. |
| display | soehne | 500 | 87.8px | 0.96 | -0.05em | size clamp(48px,6.1vw,88px) | Opening promise. |
| quote-stat | soehne | 500 | 86.4px | 1 | -0.05em | size clamp(56px, 6vw, 88px) | Single contrasting number alongside a testimonial. |
| tile-stat | soehne | 500 | 63.4px | 0.95 | -0.05em | size clamp(40px, 4.4vw, 64px) | Primary number inside a proof tile. |
| section-heading | soehne | 500 | 58px | 1.02 | -0.04em | size clamp(34px, 4.1vw, 58px) | Section lead and stacked three-line outcome claim. |
| quote | soehne | 500 | 37.4px | 1.15 | -0.04em | fixed | Editorial quotation on parchment. |
| module-title | soehne | 500 | 24px | 1.2 | -0.025em | size clamp(20px, 1.7vw, 24px) | Feature tabs and ruled row titles. |
| lead | soehne | 400 | 23px | 1.42 | -0.018em | size clamp(19px, 1.6vw, 23px) | Hero and section supporting paragraphs. |
| specimen-title | soehne | 400 | 20px | 1.15 | -0.02em | fixed | Centered title under the cloudy disc. |
| small-title | soehne | 500 | 18px | 1.3 | -0.015em | fixed | Compact listening-card title, FAQ question, and logo strip lead. |
| body | soehne | 400 | 17px | 1.6 | -0.008em | fixed | Descriptions under feature or card titles. |
| specimen-hint | soehne | 400 | 16px | 1.2 | normal | fixed | Muted cursor-prefixed instruction, outside the card. |
| button | soehne | 500 | 15px | 1.4 | -0.01em | fixed | Filled and outlined warm CTA pair. |
| reference-link | soehne | 500 | 15px | 1.4 | -0.021em | fixed | Ruled detail and methodology links. |
| nav-label | soehne | 500 | 14px | 1.5 | -0.005em | fixed | Warm header links. |
| caption | soehne | 400 | 14px | 1.5 | -0.005em | fixed | Methodology notes, metric interpretations and dark footer links. |
| eyebrow | soehne | 500 | 13px | 1.3 | 0.08em, uppercase | fixed | Small verb above a feature selector title. |

### Page-type variants

| Only for | Recipe | Font | Weight | Size | Line height | Tracking | Scales with viewport | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| solution detail proof sections | detail-stat | soehne | 300 | 128px | 0.9 | -0.04em | size clamp(72px, 9vw, 128px) | Anchor metric opposite a stack of smaller cited figures. |
| flagship credentials or externally validated milestones | credential-display | soehne | 500 | 115.2px | 0.84 | -0.06em | size clamp(64px, 8vw, 124px) | Cream letters filling a wine proof cover. |
| product walkthroughs | tour-close | soehne | 600 | 68px | 0.98 | -0.05em | size clamp(40px, 5vw, 68px) | Left-aligned final proposition beside conversion copy. |
| product walkthrough openings | tour-display | soehne | 600 | 64px | 1.02 | -0.04em | fixed | Petrol headline in upper left of the landscape. |
| solution pages | solution-display | soehne | 600 | 64px | 1 | -0.04em | fixed | Balanced left-side promise on white. |
| solution pages | solution-heading | soehne | 600 | 48px | 1 | -0.04em | fixed | Section leads and short closing call. |
| solution pages | solution-faq | soehne | 800 | 48px | 1 | -0.04em | fixed | FAQ title above a single column of rules. |
| product walkthroughs | tour-heading | soehne | 600 | 44px | 1.05 | -0.04em | size clamp(30px, 3.2vw, 44px) | Numbered chapter headings. |
| coverage or compatibility indexes | ticker | soehne | 500 | 31.7px | 1.4 | -0.03em | size clamp(22px, 2.2vw, 32px) | Moving names in the ruled coverage index. |
| solution catalogs | catalog-title | soehne | 800 | 24px | 1 | -0.04em | fixed | Short category-card titles. |
| solution catalogs | catalog-stat | soehne | 300 | 24px | 1 | -0.04em | fixed | Outcome figure at bottom of catalog card. |
| solution pages | solution-lead | soehne | 400 | 20px | 1.5 | -0.02em | fixed | Detail opener, section intro and final call support. |
| product walkthroughs | tour-prose | soehne | 400 | 18px | 1.45 | -0.02em | fixed | Chapter introduction, typically limited to 540px. |
| benchmark exhibits | readout | v7Mono | 500 | 14px | 1.4 | -0.02em | fixed | Right-aligned highlighted benchmark numbers. |
| white editorial pages | compact-button | soehne | 500 | 14px | 1 | -0.023em | fixed | Short actions on white editorial layouts. |
| developer exhibits | code-body | SF Mono | 400 | 13.5px | 1.75 | -0.024em | fixed | Numbered lines in a dark code window. |
| playable sample exhibits | duration | v7Mono | 500 | 13px | 1.3 | -0.02em | fixed | Elapsed or total time at right edge of waveform. |
| product walkthroughs | tour-counter | soehne | 600 | 13px | 1.4 | 0.02em | fixed | Current chapter before a muted slash and total. |
| white editorial pages | sitemap-label | soehne | 500 | 12px | 1 | 0.06em, uppercase | fixed | Headings in the light sitemap. |
| solution pages | catalog-category | soehne | 500 | 11px | 1 | 0.06em, uppercase | fixed | Card category or step marker. |

Sizes are for a 1440px-wide desktop window. Recipes with a viewport formula grow and shrink with the window; use the formula (for example in `clamp()`), not the fixed pixel value.

**Notes:**

- Favor sentence case and use a single grotesk from promise to footnotes. Tighten the display to −0.05em; return to almost neutral tracking for small prose. Letterspaced capitals identify a category, not the main message.
- Let medium weight dominate warm layouts. The colder editorial variants make headings heavier and use light figures as a counterweight; don’t carry that weight contrast into every warm chapter.

## Layout

**Density:** Airy between chapters, compact inside exhibits. Repetition comes from rules and aligned edges rather than padding every line into a card.

### Spacing

| Value | Use |
| --- | --- |
| 8px | Caption below a number and small stacked labels. |
| 12px | Paired actions and eyebrow/title stacks. |
| 16px | Catalog grid gutter and compact lead stack. |
| 24px | Default horizontal gutter, FAQ row insets, paired card spacing. |
| 32px | Lead-to-action rhythm and deeper padding inside evidence panels. |
| 56px | Gap from heading cluster to major proof or diagram. |
| 64px | Divider between stacked introduction and exhibit; wider split in white editorial layouts. |
| 80px | Solution section padding. |
| 112px | Product chapter and split closing padding. |
| 144px | Default major warm band padding, top and bottom. |

### Containers and grids

- **Warm editorial frame**: max width 1360px · 12 columns · gap 24px · side padding 64px. Centered border-box wrapper; 1232px usable at desktop. Use 6/6 for the opening and proof comparisons, and 5/7 when an exhibit needs more room.
- **White editorial frame** (only for white editorial pages): max width 1280px · 12 columns · gap 24px · side padding 80px. 1120px usable; landscape bleeds beyond the wrapper, but chapter diagrams and matrices sit inside it.
- **Catalog grid** (only for solution pages): max width 1120px · 3 columns · gap 16px. Even-height use-case cards; four narrower columns for process steps on a detail page.

## Corner radius

| Only for | Element | Radius |
| --- | --- | --- |
|  | Conversion button | 4px |
|  | Paper panels | 6px |
|  | Round playback | 50% |
| white navigation and solution pages | Compact editorial action | 6px |
| product walkthrough opening and closing | Square tour action | 0px |

## Surfaces and depth

### Shadows

| Name | Value | Use |
| --- | --- | --- |
| Card rim | `0px 1px 0px 0px rgba(255,255,255,0.5) inset` | Thin light catching the specimen card edge. |
| Inset product window lift | `0px 1px 2px 0px rgba(28,10,8,0.06), 0px 12px 32px -20px rgba(28,10,8,0.28)` | Only the inset product window, not every information card. |

### Surfaces

#### Ruled paper · level 0

**Use:** Default page with alternating warm bands.

**CSS:** `background-color: #f9f7f0; border-top: 1px solid rgba(34,21,18,0.12)`

**Observed:** Oat carries benchmarks and code, parchment carries a quote, and the closer gets a lighter cream. Faint vertical guides continue just outside the inner content edges on the atmospheric bands.

**Transfer:** Keep the page mostly opaque matte paper. Use the seams to mark chapters, not to outline every text block.

#### Oat well · level 1

**Use:** Mount for the opening specimen stack or a product exhibit.

**CSS:** `background-color: #f3f0e6; border: 1px solid rgba(34,21,18,0.22); border-radius: 6px`

**Observed:** A pale board behind the lighter cards; the well is not itself a raised tile.

**Transfer:** Use depth on objects within the board rather than a strong shadow behind the entire board.

#### Shared-seam matrix · level 1

**Use:** Multiple evidence cells or two options in one unit.

**CSS:** `background-color: rgba(34,21,18,0.22); border: 1px solid rgba(34,21,18,0.22); border-radius: 6px; gap: 1px; overflow: hidden`

**Observed:** Opaque ivory cells expose the narrow seams; the rounding belongs to the outer frame.

**Transfer:** Use one continuous frame rather than individually floating rounded tiles.

#### Espresso terminal · level 1

**Only for:** developer exhibits

**Use:** Code example on a lighter band.

**CSS:** `background-color: #241210; color: #f6f3e8; border: 1px solid rgba(246,243,232,0.14); border-radius: 6px`

**Observed:** Quiet blush syntax and cream text; short header with method, route and Copy separated by a fine horizontal rule.

**Transfer:** Show one actionable example with a small set of tabs outside the window, not an entire editor.

#### White and fog bands · level 0

**Only for:** white editorial pages

**Use:** Alternate copy, diagrams and matrices without the warm paper tint.

**CSS:** `background-color: #ffffff`

**Observed:** Fog marks selected chapters and the light sitemap. The product narrative uses one burnt-orange full bleed with white ink.

**Transfer:** Keep color changes at section scale and use the strong band for the mechanism worth emphasizing.

#### Detail haze · level 0

**Only for:** solution detail openings

**Use:** Back the single specimen card with a barely visible wash.

**CSS:** `background-image: radial-gradient(520px 420px at 82% 32%, rgba(0, 24, 71, 0.07) 0%, rgba(92, 109, 83, 0.05) 42%, rgba(255, 255, 255, 0) 72%)`

**Observed:** Cooler near the card, white behind the title.

**Transfer:** Let the effect disappear at normal reading distance rather than tinting the whole page.

## Components

### Paper navigation

**Use:** Top line in the warm opening.

**CSS:** `height: 76px; gap: 24px; align-items: center; justify-content: space-between`

**Text style:** `nav-label` — soehne 500 · 14px/1.5 · tracking -0.005em

**Observed:** Small wordmark left, compact run of links in the center, login and a shorter wine button right. The white editorial variant uses a fixed white 72px bar with outlined trial and amber conversion buttons.

**States:** Declared: hover link color #221512; focus-visible outline 2px solid #a6303f with 3px offset.

### Primary button

**Use:** Main conversion in opening, plan comparison or closer.

**CSS:** `background-color: #6c2a2d; color: #f9f7f0; height: 46px; padding: 0px 20px; gap: 10px; border: 1px solid transparent; border-radius: 4px`

**Text style:** `button` — soehne 500 · 15px/1.4 · tracking -0.01em

**Observed:** Sentence-case verb phrase with a slim right arrow; navigation uses a 44px no-arrow variant.

**States:** Declared: hover background #4a1419; focus-visible outline 2px solid #a6303f with 3px offset.

### Outline button

**Use:** Hands-on alternative beside the main action.

**CSS:** `background-color: transparent; color: #221512; height: 46px; padding: 0px 20px; border: 1px solid rgba(34,21,18,0.22); border-radius: 4px`

**Text style:** `button` — soehne 500 · 15px/1.4 · tracking -0.01em

**Observed:** Text only; align the pair on one baseline without adding an icon to both.

**States:** Declared: hover border #221512; focus-visible outline 2px solid #a6303f with 3px offset.

### Ruled reference link

**Use:** Method, docs, case studies and supporting records.

**CSS:** `color: #221512; border-bottom: 1px solid #221512; padding-bottom: 2px; gap: 8px`

**Text style:** `reference-link` — soehne 500 · 15px/1.4 · tracking -0.021em

**Observed:** Rule spans the label and northeast arrow; stop at content width rather than stretching across the column.

**States:** Declared: focus-visible outline 2px solid #a6303f with 3px offset.

### Specimen card

**Use:** The interactive object inside the opening well.

**CSS:** `width: 296px; height: 360px; background-color: #f6f6f1; background-image: radial-gradient(135% 95% at 50% -12%, rgba(255,255,255,0.68), rgba(0,0,0,0) 56%); border: 1px solid rgba(21,21,21,0.2); border-radius: 6px; box-shadow: 0px 1px 0px 0px rgba(255,255,255,0.5) inset; padding: 34px 24px 28px`

**Text style:** `specimen-title` — soehne 400 · 20px/1.15 · tracking -0.02em

**Observed:** Center the cloudy disc, put a 39px white play control over it, then a miniature 11px uppercase label and the prompt. Place a muted cursor hint outside, below the object. In a carousel, center the active card over two slightly angled siblings, with chevrons at the edges.

### Proof tile

**Use:** A metric and its source within the Shared-seam matrix.

**CSS:** `padding: 28px; gap: 32px`

**Text style:** `tile-stat` — soehne 500 · 63.4px/0.95 · tracking -0.05em

**Observed:** Monochrome mark top left and northeast arrow top right, figure then a small caption below. Make the whole tile one destination.

### Playback disc

**Use:** Samples on dark covers and in the fan.

**CSS:** `background-color: #f9f7f0; color: #221512; width: 46px; height: 46px; border-radius: 50%`

**Observed:** Solid triangle centered slightly to the right. On a light benchmark card invert to a 48px wine disc; dark fan scales play to roughly 41–46px across positions. Follow with hairline waveform bars and a mono duration.

**States:** Declared: hover transform scale(1.04); focus-visible 2px outline in #d9a99c with 3px offset on dark cards.

### Question row

**Use:** Objection handling and openable answers.

**CSS:** `padding: 24px 0px; gap: 24px; justify-content: space-between`

**Text style:** `small-title` — soehne 500 · 18px/1.3 · tracking -0.015em

**Observed:** Place a lightweight plus at the far right, separators between rows, and a 16px answer at 1.6 line height under the question. White solution editorial pages instead put the title above the list and use small chevrons on 68px summaries.

### Dark sitemap

**Use:** Final navigation and small-print layer after the warm closer.

**CSS:** `background-color: #241210; padding-top: 80px; padding-bottom: 40px`

**Text style:** `caption` — soehne 400 · 14px/1.5 · tracking -0.005em

**Observed:** Brand and one short descriptive line in a wider column, then seven link groups with 24px gutters. A fine cream-alpha rule divides the final copyright and credential line. There is no newsletter control in this variant.

### Compact amber action

**Only for:** white editorial navigation and solution conversion rows

**Use:** Main action beside smaller outlined or plain-text controls.

**CSS:** `background-color: #f9a900; color: #151515; border: 1px solid #f9a900; border-radius: 6px; padding: 8px 12px; height: 32px`

**Text style:** `compact-button` — soehne 500 · 14px/1 · tracking -0.023em

**Observed:** No trailing icon. Tour hero and tour ending use square-corner navy and black actions respectively; solution detail hero uses black fill with an outlined proof link.

**States:** Declared: hover opacity 0.9; active scale 0.98.

### Catalog card

**Only for:** solution catalogs

**Use:** Scan by category with customer evidence at the foot.

**CSS:** `background-color: #ffffff; border: 1px solid rgba(21,21,21,0.2); border-radius: 6px; padding: 24px; min-height: 280px`

**Text style:** `catalog-title` — soehne 800 · 24px/1 · tracking -0.04em

**Observed:** Outline icon where useful, then single color dot and small uppercase category, title and brief description. Push the proof to the bottom above attribution, separated by a 10% charcoal rule; align the light numeral and its caption on the baseline.

## Imagery and graphics

### Clouded specimen disc

**Use:** Central emblem in the hero object.

**Observed:** Small circular wash of sand, off-white and dusty rose with a soft diagonal cloud across the middle, not a glossy sphere on a black field. The side specimens show stronger coral or burgundy through the same milky veil.

**Transfer:** Use the same tactile disc as the cover for one genuine product interaction or short walkthrough.

**Build:** Clip to a 164px circular mask. Over a muted beige base layer three off-center ellipses: rgba(255,255,245,.85) at 28% 55%, rgba(183,146,111,.55) at 67% 24%, rgba(161,88,81,.32) at 72% 84%. Blur by 12–18px and add subtle grayscale fractal noise under the white play control. Avoid a shiny rim.

### Grained sample fan

**Use:** A compact, saturated gallery in the otherwise pale scroll.

**Observed:** Six tall overlapping specimen cards form a shallow arch; their low centers carry the text and controls while the top holds spare context metadata. Edge cards are lower and lean outward. Matte wine, dusty rose, olive, plum, rust and brown have diffuse corner light.

**Transfer:** Fan representative scenarios, short recordings or step previews; keep each card useful even as a static specimen.

**Build:** In a 560px-high stage, use card heights around 450–478px, 6px corners and 26px internal padding. Overlap near 73px, rotate the outermost cards about ±10deg and drop them roughly 38px. Layer light-tinted radial ellipses at 15% 0% and 100% 100% fading by about 62–66%; apply a tiled 180px SVG fractal-noise overlay at 0.32 opacity. At the bottom set 1–3px rounded waveform bars at varied heights, 0.42 opacity, and the Playback disc.

### Five rising strands

**Use:** Full-bleed graphic under the final CTA.

**Observed:** Red, green, blue, gold and violet hairlines run horizontally from the lower left, rise together in a single rounded step just left of center, then go flat through the right edge. All are separate, unfilled and on cream.

**Transfer:** Use this bend as a graphic transition to the dark sitemap even when there is no product art.

**Build:** Full-width SVG viewBox 0 0 1440 300. Start first path around y=210, run to x=565, curve to x=600 y=155, then curve up to x=685 y=26 and continue flat to the right. Offset subsequent strokes downward about 14 units and shift their bends right slightly. Use roughly 2px strokes in muted coral, green, sky blue, gold and lilac; no arrows, fills or blur.

### Product specimens and plotted evidence

**Use:** Proof next to short explanatory copy.

**Observed:** Warm thin-edged product window has a tightly ruled settings column and a dotted process canvas with solid and dashed nodes. The benchmark uses a short run of low bars, labels left, numbers right, one wine highlight, one ink reference, and a small plain-language method note below a rule.

**Transfer:** Show a single workflow on a warm mat and one defensible chart, instead of shrinking an entire application into the section.

**Build:** Use small outlined rectangles and a 1px radial-dot pattern in coffee ink at 22% alpha for the diagram canvas. Draw thin orthogonal connectors, distinguishing optional paths with a dash. For comparisons, use 10px bar tracks with nearly square ends and a dedicated numeric column.

### Petrol horizon

**Only for:** product walkthrough openings

**Use:** Full-bleed landscape behind live text.

**Observed:** A row of dark blue lattice towers recedes toward the center, connected by bowed cables. Soft cream and apricot sky, pale sun, blue-gray plane and long angular shadows; a few tiny red birds give scale. Upper left is open for headline; a small dialogue fragment sits down near the horizon field.

**Transfer:** Use a physical metaphor for the product’s mechanism, with one silhouetted foreground object and a few diminishing repetitions.

**Build:** Build a 675px scene with cream sky warming to pale peach around 70%, then haze and dusty blue below the horizon. Add a small blurred warm-white sun at about 76% across and 52% down. Draw progressively smaller navy structures toward the center with SVG diagonals and shallow hanging cables; stretch their translucent shadows down-left. Keep high contrast detail out of the copy area.

### Technical plates

**Only for:** product walkthroughs

**Use:** One visual argument per numbered chapter.

**Observed:** Monochrome factory route comparison, rack cutaway, waveforms, boxes along a dotted path, stepped rollout bar, framed analytics and a tower seen from below. A blue rectangular exhibit presents a navy-framed handset with a hard offset shadow; one orange plate inverts the process to thin cream lines.

**Transfer:** Draw each mechanism as a labeled SVG diagram rather than repeating the same generic interface card. Use charcoal hairlines, mostly flat white or fog, and a few orange signal marks.

### Icons

**Observed:** Small outline arrows, checks and chevrons use round caps; warm CTA and reference actions typically use 16px icons at 1.8px stroke. The solution list chevrons are 14px with 1.5px strokes. Media uses solid triangles and tiny cursor hints.

**Transfer:** Pick directional and functional symbols over decorative badges; use the current text color for strokes.

## Section recipes

How recurring sections are built.

### First screen: Paper stage opening

**Observed:** A 76px Paper navigation tops the 944px warm opening. In the Warm editorial frame the content spans 1232px: left and right each take six columns, vertically centered as a pair, with roughly 101px breathing room above and below the stage area. Back to front: ivory field and faint guides, 604×666px Oat well, two receding cream cards, the centered Specimen card and its clouded play disc; edge chevrons and the muted cursor hint sit on the stage. The left headline takes two tightly locked lines, then lead copy no wider than 540px and a Primary button plus Outline button with a 12px gap. Within the first 900px the entire title, support, actions and stage are visible; logo proof starts after the opening.

**Transfer:** Give the right half a tactile stand-in for the product’s benefit; if media is unavailable use designed sample output and a working preview or walkthrough. For a product tour use the Petrol horizon with upper-left copy and compact square actions; for a solution index put a staggered transcript in the right column on white; for a solution detail use one freestanding specimen card over Detail haze.

**Avoid:** Do not center the copy above a full-width dashboard, tuck the preview behind the headline, or turn the cards into luminous glass.

**Text style:** `display` — soehne 500 · 87.8px/0.96 · tracking -0.05em

### Editorial heading and exhibit

**Observed:** Use the section-heading and lead recipes. Stack them at left with a 16–28px separation, or top-align the lead across the right-hand columns for broader chapters. A stacked intro leaves 56–64px before the exhibit. The feature selector uses an uppercase eyebrow over each 24px title, a stronger top rule and an explanation only for the chosen row; its inset product specimen occupies the right two thirds.

**Transfer:** Pair a capability statement with an artifact that shows it working; use a few readable selectors instead of six equivalent isolated feature boxes.

**Text style:** `section-heading` — soehne 500 · 58px/1.02 · tracking -0.04em

### Benchmark spread

**Observed:** On oat, a text column and a specimen or short player face a separate 604px paper figure. Rank comparison bars in aligned rows, explain the test in a 14px caption below a rule, and offer a Ruled reference link on the copy side.

**Transfer:** Use a measurable test with a named method, baseline and interpretive note. Move dense measurements into a tidy figure, not the headline.

### Proof as print

**Observed:** Pair a left-aligned stack of short outcome phrases with a 2×2 Shared-seam matrix of Proof tiles. The testimonial variation uses one 37.4px quote across two thirds of a parchment spread, with a vermilion quote-stat and caption beyond a vertical separator. For a major credential, a 604px-wide cover puts the 115.2px credential-display low on a 300px deep wine field, with pale metadata rows below and a ruled list of companion records to its right.

**Transfer:** Use real citations or validations. Let one cover or figure dominate; keep the rest in a compact ledger.

### Instrument exhibits

**Observed:** Paired demos combine a wine or olive header, reversed title, playback and a pale body of ruled facts. The developer split puts the Espresso terminal and small tab bar opposite a 5-column heading/benefits stack, with a small baseline of specs below. A coverage index puts 31.7px moving names in a 94px ruled strip, fades the ends and provides a pause control.

**Transfer:** Use the fan for scenarios and the terminal only for an actual developer feature; use the ruled ticker as a readable name index for supported formats, markets or integrations instead of a decorative stock ribbon.

### Implementation and objections

**Observed:** Two implementation choices share one frame with checklist rows, then a four-step timeline starts with a 2px dark rule and uses fine vertical separators. The FAQ is a separate split, 5 columns for the heading and 7 for Question rows.

**Transfer:** Compare genuine routes to adoption side by side and put process effort on its own timeline. Reserve FAQs for questions readers ask before committing.

### Monumental cream close

**Observed:** Centered closing-display up to 980px wide; warm cream band about 1006px tall, with roughly 216px top padding. Center a narrow lead, then the matched CTA pair. After generous lower breathing room, the 300px field for Five rising strands runs edge to edge and meets the Dark sitemap directly.

**Transfer:** Restate the promise with a stronger reason to trust it, not a new topic. Keep the band architectural and give the graphic the entire width.

**Text style:** `closing-display` — soehne 500 · 100.8px/0.96 · tracking -0.05em

### Serial chapters and split close

**Only for:** product walkthroughs

**Observed:** Use 112px chapter padding; 13px counter with orange current number and muted total sits above the 44px heading and short tour-prose. Alternate full diagrams below the header with side-by-side technical plates. One orange chapter presents a loop diagram and numbered ruled steps in white. After the compact credential strip and six-part accordion inventory, close with the 68px title on the left and supporting copy plus square black and outline actions to the right.

**Transfer:** Make the index count match the actual narrative. Give each chapter one mechanism, then let a dense inventory carry secondary features.

**Text style:** `tour-heading` — soehne 600 · 44px/1.05 · tracking -0.04em

### Catalog and detail ledgers

**Only for:** solution pages

**Observed:** Use 80px bands and 48px leads. Catalog uses a heading with far-right tertiary link, 44px plain filter buttons (black selected), then the Catalog card grid. Detail uses 920px numbered ledgers with a light 32px index and bold small title, or 1020px rows pairing title and description across. A 128px light metric sits opposite a stack of 48px figures separated by rules; superscript bracket links point to a Sources list. Integration logos sit centered in a 6×2 ruled tray; credential badges sit in a 4-up tray, drawn as small sand-colored shields.

**Transfer:** Use filterable grids only when there are meaningful groups. For one workflow, use numbered evidence, a definition panel and an ordered process rather than a miniature catalog.

**Text style:** `solution-heading` — soehne 600 · 48px/1 · tracking -0.04em

### White editorial ending

**Only for:** white editorial pages

**Observed:** Solution pages place the FAQ title above the rows. After the FAQ (and bracketed sources when needed), a short left-aligned 48px close with 43px vertical insets has a 20px support line, then a compact amber action and plain text alternative. Tours instead use the split close. Both flow into the same fog sitemap: 40px top padding, wordmark opposite a white email field and black Subscribe button, seven columns with 16px gaps and uppercase labels, then copyright and small social icons.

**Transfer:** Keep the last action economical on white; use the footer for navigation and updates, not another sales pitch.

**Text style:** `solution-heading` — soehne 600 · 48px/1 · tracking -0.04em

## Page flow

**Storyline:** Promise → show the product or mechanism → substantiate with named evidence → answer adoption and trust questions → restate the outcome → sitemap.

### Flagship landing for a product that needs memorable demonstration and credibility

1. **Promise and demonstration** — Paper stage opening with playable specimen.
2. **Social proof** — Small trust claim and two rows of quiet logos.
3. **Capabilities and comparison** — Ruled selectors with inset workflow, benchmark spread, paired listening cards.
4. **Quantified proof** — Quote and colored figure, then a ruled outcome matrix.
5. **Trust and breadth** — Typographic credential cover, three technical columns, ruled ticker, grained fan and terminal exhibit.
6. **Adoption and objections** — Two routes to implementation, ruled timeline, split FAQ.
7. **Closing call** — Monumental cream close and dark sitemap.

**Transfer:** Reorder these around the new buyer’s strongest proof; retain the specimen staging, concentrated color, oversized figure and graphic close.

### Technical walkthrough of the mechanism

1. **Promise** — Full-bleed dusk landscape with short CTA pair and dialogue fragment.
2. **Capability chapters** — Numbered diagrams explain architecture, runtime, latency, safeguards, rollout and measurement; the improvement loop gets one orange inversion.
3. **Interoperability** — Partner list and tower plate, then blue handset exhibit with channel tabs.
4. **Assurance and detail** — Compact credential tray and indexed feature inventory.
5. **Closing call** — Split white close, docs alternative and light subscription sitemap.

**Transfer:** Use an illustrated metaphor with numbered plates for a complex mechanism, and alternate tall scenes with shallow explanatory diagrams.

### Help a reader choose among use cases or industries

1. **Promise and demonstration** — White split with pastel alternating transcript blocks and timestamp labels, followed by a logo strip.
2. **Discovery** — Filterable use-case matrix, then a parallel category matrix on fog.
3. **Proof** — Bordered quote with attribution and light numeric result.
4. **Fit and assurance** — Partner and credential trays with small directional links.
5. **Objections and closing call** — Single-column FAQ, brief amber-led close, light subscription sitemap.

**Transfer:** Keep the right side of the hero a usable example and make every card searchable by task or audience, with one proof datum at the foot.

### Explain one application in enough depth to support evaluation

1. **Promise and demonstration** — White hero with single specimen on haze, proof link and subsequent logo strip.
2. **Definition and capability** — Definition panel, numbered benefit ledger, task-and-description ledger and short feature trio.
3. **Assurance and adoption** — Plain-language trust band, badges in tray and four bordered implementation steps.
4. **Quantified proof and fit** — One 128px anchor stat with cited rows, integration text and logo tray.
5. **Objections, attribution and closing call** — Chevrons above a compact Sources list, amber-led close and light subscription sitemap.

**Transfer:** Use a quiet explanatory page with cited outcomes and a specific real-world sample; stay with one audience or job.

## Writing

Direct and unusually literal about what happens under pressure. A short confident claim is followed by the mechanism, the constraint or the test that makes it credible.

**Do not copy:** Do not reuse another brand’s wordmark, proprietary art, named offerings, customer names or quotations, numerical results, certifications, or performance claims as your own. The examples below show phrasing, not facts for a new product.

- **Addressing the reader:** Use ‘you’ for decisions and outcomes. Let the product or team be the subject of action verbs rather than leaning on an abstract brand ‘we’.
- **Rhythm:** Short sentence-case headlines, often a blunt contrast or two short sentences. Follow them with one or two plain sentences of more specific prose. No exclamation marks.

| Role | Pattern | Typical length | Examples of the pattern |
| --- | --- | --- | --- |
| Hero headline | Name the product or category and the hard case it handles. | 5–9 words | “Order food in one sentence.” |
| Capability heading | Use a verb and the failure mode it prevents. | 4–9 words | “Block the dishes you can’t eat.” |
| Support | Describe a mechanism and its consequence in plain sentences. | 1–2 sentences | “A dish with your allergen can’t enter the cart. The order waits for your yes.” |
| Evidence caption | Put the scope and baseline directly below the number. | 4–12 words | “restaurants across six cities” |
| Action | Verb plus the next tangible thing. | 2–5 words | “Try Genie”<br>“See how it works” |
| Closing line | Restate the job in one decisive imperative. | 3–7 words | “Say what you want.”<br>“Order your usual.” |

**Words and phrasing to use:** build; run; test; ship; in production; with full context; end to end; on your own systems

**Avoid:** revolutionary; seamless transformation; unlock the future; magical; unprecedented; learn more when the destination can be named

**Rules:**

- Lead with a real task and use verbs that imply an observable action.
- For a metric give unit, baseline or time window, and a link to supporting detail when available.
- State rollout, plan and testing constraints in prose or a small nearby caption, not in an asterisk wall.
- Write FAQ headings in the reader’s language; start replies with the answer, then explain what happens.

## Do's and Don'ts

### Do

- Let the warm spread breathe with 144px chapter insets and 24px columns.
- Keep the primary and alternative at 46px and one line of copy.
- Use a shared outer 6px frame on a proof grid with 1px internal seams.
- Pair the headline figure with a compact caption rather than an oversized explanatory label.
- Put methodology beside or beneath the visual, set in 14px prose.
- On tour chapters put the 13px index above the heading, not in a floating badge.
- Use the narrow 16px directional arrow to distinguish a document link from a button.

### Don't

- Don’t use 9999px lozenges for the sales and trial buttons; the circular silhouette belongs to media controls.
- Don’t paint every second band wine or plum; the large default surfaces are nearly neutral.
- Don’t give every card a hovering shadow or a large rounded corner; use the faint coffee outline.
- Don’t set technical figures in a wide sci-fi display face or body paragraphs in mono.
- Don’t use amber buttons on the warm paper landing just because they appear in white editorial navigation.
- Don’t convert the ruled task ledgers or FAQs into a grid of equal icon tiles.
- Don’t put a heavy black bounding box around warm charts; keep the 22% coffee edge and small nearly square bars.

## Motion and responsive

### Motion

**Observed:**

- Declared warm button color transitions run at 0.16s; playback grows to 1.04 on hover. Compact editorial actions declare 0.15s color/transform transitions and 0.98 active scale.
- The coverage name strip declares a 90s linear loop; logo marquee rules include a 60s linear loop.

**Transfer:**

- Keep interaction cues localized to the sample, the selection and the readout. Give the coverage strip a pause control and a static readable state.

**Unknown:**

- Timing and easing of canvas playback and scroll-driven choreography are not specified.

### Responsive

**Observed:**

- Declared styles cluster around 640px, 768px and 1024px. The warm hero grid declares a single-column layout below the large breakpoint; the catalog grid declares a two-column intermediate state.

**Transfer:**

- Stack warm promise over the stage at narrow widths, retaining the focused central object and visible action pair. Turn the fan into a horizontally scannable set without shrinking labels; let proof and task matrices reflow without breaking their ruled alignment.

**Unknown:**

- Mobile proportions of the specimen well and the mobile fan choreography are unspecified.

## How to use this guide

1. Start from the Essentials and the first-screen recipe; where the guide offers variants, use the default named for a new marketing page.
2. Plan the page before building: map your content onto the section recipes and page flow, then check the plan against the Do's and Don'ts.
3. Build with the tokens and component specs; recreate signature graphics with their build recipes instead of generic decoration, and use the named font substitutes if a font is unavailable.
4. Render the page at desktop and mobile widths, compare it with the Essentials and the Don'ts, and fix the differences before you finish.

## Twiggy Genie screens

How the backend maps onto the components above. No new colors, type sizes or radii.

| Screen or state | Data | Component |
| --- | --- | --- |
| Landing opener | None | Paper stage opening: headline “Order food in one sentence.”, `lead`, Primary “Try Genie” and Outline “See how it works”; the Oat well holds a Specimen card showing a sample request, its readout and the preview, over two receding cream cards |
| Sign up and profile | Email, password, address, city, diet, allergens, default budget | Warm editorial frame; Question-row style ruled fields; diet as a row of Outline buttons with the selected one filled; allergens as toggled Outline buttons; Primary button to save |
| Chat | Streaming messages | Paper canvas; user messages in a 6px panel with the Panel outline; assistant text in `body`, no bubble |
| Tool trace | Tool name and result summary | `readout` (v7Mono 14px) rows separated by Paper seam rules; 16px outline icons at 1.8px stroke, spinner then check |
| Cart panel | Items, quantity, price, total, ETA | Shared-seam matrix on Oat; quantity stepper as small Outline buttons; total in `module-title` |
| Order preview | Items, total, address, ETA, confirmation | Paper panel with Primary “Confirm order” and Outline “Edit cart” |
| Above ₹2,000 | High-value flag | The total restated in `lead`, then a second Primary button |
| Warnings and refusals | Over budget, allergen, diet, closed | `body` text with a Vermilion `eyebrow` category mark; no alert box |
| Order status | Placed, Accepted, Preparing, Out for delivery, Delivered, Cancelled | Five-step timeline from the Implementation recipe: 2px dark rule, fine vertical separators, current step in Wine |
| MCP page | Endpoint URL, test token | Espresso terminal with `code-body`, one Copy action, a small tab bar outside the window |
| Eval results | Task success, violations, tool calls, latency, cost | Benchmark spread: ranked bars, `readout` numbers, method note in `caption`; report failures too |
| Closing | None | Monumental cream close and Five rising strands, then the Dark sitemap |

**Genie motion:** animate only transform and opacity. Messages and trace rows enter with a short upward fade, cart rows enter and leave the same way and the total counts to its new value, and the status timeline advances as the order changes. Buttons keep the declared 0.16s color transition. Honor `prefers-reduced-motion` by removing movement and loops.
