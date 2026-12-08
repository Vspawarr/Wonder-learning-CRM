---
name: wonderlearning-pptx
description: Build PowerPoint (.pptx) decks in the Wonder Learning India brand theme - Wonder purple #6C2D91 with the logo's six puzzle colours (red, orange, green, yellow, blue, purple) as a rainbow band, rounded cards, the Wonder Learning logo on the cover and footer, company contact on the closing slide. Use this skill for ANY presentation, deck, slides or PPT made for Wonder Learning / Wonder Learning India Pvt. Ltd. - school pitch decks, kit / curriculum presentations, franchise or partner proposals, parent orientation, teacher training, sales reviews, management reports, price lists shown as slides - and whenever the user says "Wonder Learning theme", "our brand colours", "Wonder style" or "make it look like Wonder Learning", even if they don't repeat the colour rules. Default to it for any deck in a Wonder Learning work context.
---

# Wonder Learning PowerPoint theme

Wonder Learning India (preschool curriculum and kits, Pune; tagline "Empowering Child Education") wants every deck to
look like its brand: the purple of the logo, the six puzzle-piece colours of "W-O-N-D-E-R" used as accents, friendly
rounded shapes, and lots of white / pale-lilac space, so slides feel cheerful for preschools but still professional for
school owners and principals. This skill bundles a ready theme so every deck comes out consistent.

## What's in the skill

- `scripts/wl_theme.js` - the theme for **pptxgenjs**: colours (`wl.C`), fonts (`wl.F`), and slide builders
  (cover, section divider, bullets, cards, big numbers, table, two columns, closing) plus `heading`, `footer`,
  `rainbow`, `logo` and chart colours for custom slides. Read it once before building; the builders cover most decks.
- `assets/wonder-logo.png` - the official logo (600 × 266, transparent). The builders place it; for custom slides use
  `wl.logo(slide, x, y, width)`.

## How to build a deck

1. Plan the story first: one message per slide, short titles (they read like headlines), 3-6 bullets at most.
   Use the user's own content and numbers. Don't invent statistics, prices, school counts or testimonials; if a
   layout wants numbers the user didn't give, ask, or use a different layout.
2. Install and use pptxgenjs (Node): `npm install pptxgenjs` in a working folder, then a script like:

```js
const pptxgen = require("pptxgenjs");
const wl = require("<skill-dir>/scripts/wl_theme.js");

const pres = wl.newDeck(pptxgen, { title: "LKG Kit 2027-28" });           // 16:9, fonts, page numbers
wl.titleSlide(pres, { title: "…", subtitle: "…", presenter: "…", date: "…" });
wl.sectionSlide(pres, { number: 1, title: "Our curriculum", subtitle: "…" });
wl.contentSlide(pres, { title: "…", subtitle: "…", bullets: ["…", { text: "…", sub: ["…"] }], image: "photo.jpg" });
wl.cardsSlide(pres, { title: "…", cards: [{ title: "Class Connect", text: "…" }, /* up to 6 */] });
wl.statsSlide(pres, { title: "…", stats: [{ value: "120+", label: "Partner schools" }, /* up to 4 */], note: "…" });
wl.twoColumnSlide(pres, { title: "…", left: { heading: "…", bullets: [] }, right: { heading: "…", bullets: [] } });
wl.tableSlide(pres, { title: "…", rows: [["Class", "Kit", "Price"], ["LKG", "…", "₹3,000"]], note: "GST extra" });
wl.closingSlide(pres, { title: "Thank you", subtitle: "…" });             // company address, phone, web, email
await pres.writeFile({ fileName: "Wonder-Learning-<topic>.pptx" });
```

   For a slide the builders don't cover, start it with `wl.heading(slide, title, subtitle)` (returns the y where the
   body can start), draw with `wl.C` / `wl.F`, and end with `wl.footer(slide, pres)` so it matches the rest.
   Charts: spread `...wl.chartOptions()` into `addChart` options (series colours purple, orange, blue, green, red, yellow).
3. Check it before handing over: convert to images and look at every slide (text overflowing a box, overlaps,
   a title wrapping badly, empty space, unreadable contrast):
   `soffice --headless --convert-to pdf deck.pptx && pdftoppm -r 50 -png deck.pdf slide`
   Fix and re-render until clean. Long text is the usual problem: shorten it or split the slide rather than
   shrinking fonts below 14 pt.

## Brand rules (and why)

| Element | Rule |
|---|---|
| Main colour | Wonder purple `#6C2D91` for titles, cover / closing backgrounds, table headers. It is the logo's own purple, so decks read as Wonder Learning at a glance |
| Accents | The six puzzle colours in logo order: red `#E3262C`, orange `#F28C1E`, green `#6CB33F`, yellow `#F7C820`, blue `#1FA5DE`, purple `#6C2D91`. Use them for card strips, section numbers, chart series and categories, one colour per item, in this order. Not as large backgrounds: they are bright and tire the eye |
| Rainbow band | The six colours side by side: thin band at the bottom of every slide, short band under each title. It's the brand's signature; keep it, don't add other stripes |
| Backgrounds | White, or pale lilac `#F7F3FB` / `#F3E9F9` for card areas. Dark purple only for the cover, closing and the odd statement slide |
| Text | Deep plum `#24123A` for body, `#5F4F72` for secondary, `#8E80A0` for captions. Never yellow text on white (unreadable): use orange `#E8930C` for "yellow" numbers |
| Fonts | Century Gothic (headings, round like the brand's Quicksand) + Calibri (body): installed with Office, so decks look the same on any PC. `newDeck(pptxgen, { brandFonts: true })` switches to Quicksand + Figtree, only when the presenting PC has them |
| Logo | On the cover (on a white rounded card over purple), small in every footer, on the closing slide. Never stretch, recolour or put it straight on a busy picture |
| Shapes | Rounded rectangles and circles (friendly, preschool). Soft shadows only. Avoid sharp heavy borders |
| Sizes | Titles 30 pt (cover 44), body 16-20 pt, never under 12 pt |
| Contact (closing slide) | Wonder Learning India Pvt. Ltd., Flat No. 5, Guruprasad Apartment, Sun City Rd, Anand Nagar, Pune, Maharashtra 411051 · 89560 22183 · wonderlearning.in · wonderlearningindia@gmail.com (in `wl.CONTACT`; update there if they change) |

## Co-branding with a school

For a deck made for a particular school (proposal, orientation for its parents), Wonder Learning stays the main brand:
put the school's logo (if the user gives one) next to the title on the cover and on the closing slide, at most the size
of the Wonder Learning logo, and use the school's name in titles. Don't recolour the theme to the school's colours.

## Output

Save as `Wonder-Learning-<Topic>.pptx` (or the name the user asks for) and give the user the file, with one line on
what's in it (number of slides and their order). If the user asked for PDF too, export it with the same `soffice`
command.

## Other tools

If the user wants the deck in Google Slides, build the .pptx this way and tell them to open it with Google Slides
(File → Import). If python-pptx must be used instead of pptxgenjs, use the same colours, fonts, sizes and layout
rules from the table above and the logo from `assets/`.
