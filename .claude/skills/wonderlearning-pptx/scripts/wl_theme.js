// Wonder Learning India: PowerPoint brand theme for pptxgenjs (npm i pptxgenjs).
// Usage:
//   const pptxgen = require("pptxgenjs");
//   const wl = require("/path/to/wonderlearning-pptx/scripts/wl_theme.js");
//   const pres = wl.newDeck(pptxgen, { title: "Kit Presentation" });
//   wl.titleSlide(pres, { title: "…", subtitle: "…", date: "December 2026" });
//   wl.contentSlide(pres, { title: "…", bullets: ["…", "…"] });
//   await pres.writeFile({ fileName: "deck.pptx" });
// Every builder returns the slide, so more shapes can be added to it with the same colours (wl.C) and fonts (wl.F).

const path = require("path");

/** Brand colours (hex without #), from the Wonder Learning logo and the CRM theme. */
const C = {
  brand: "6C2D91", // Wonder purple: titles, title bars, primary accents
  brand2: "8A45B5", // lighter purple: gradients, secondary accents
  brandSoft: "F3E9F9", // pale lilac: card / panel fills
  bg: "F7F3FB", // page background (very light lilac)
  ink: "24123A", // body text (deep plum, not pure black)
  ink2: "5F4F72", // secondary text
  ink3: "8E80A0", // captions, footers
  line: "EBE2F3", // borders, dividers, table rules
  white: "FFFFFF",
  // The six puzzle-piece colours of the logo (W-O-N-D-E-R), in order. Use them for categories / series / icons.
  red: "E3262C",
  orange: "F28C1E",
  green: "6CB33F",
  yellow: "F7C820",
  blue: "1FA5DE",
  purple: "6C2D91",
  // Status colours (darker, readable as text)
  coral: "D9412D",
  mint: "0E8F79",
  sun: "E8930C",
  sky: "1C86C4",
};
const PUZZLE = [C.red, C.orange, C.green, C.yellow, C.blue, C.purple];

/**
 * Fonts. The brand uses Quicksand (headings) + Figtree (body), which most PCs don't have; PowerPoint would swap them.
 * So by default decks use Office-safe fonts with the same feel: Century Gothic (round, geometric, like Quicksand)
 * and Calibri. Pass { brandFonts: true } only when the deck will be shown on a PC with Quicksand / Figtree installed.
 */
const SAFE_FONTS = { head: "Century Gothic", body: "Calibri" };
const BRAND_FONTS = { head: "Quicksand", body: "Figtree" };
let F = { ...SAFE_FONTS };

const LOGO = path.join(__dirname, "..", "assets", "wonder-logo.png"); // 600 × 266, transparent background
const LOGO_RATIO = 266 / 600;

const W = 13.333; // 16:9 slide, inches
const H = 7.5;

const CONTACT = {
  company: "Wonder Learning India Pvt. Ltd.",
  tagline: "Empowering Child Education",
  address: "Flat No. 5, Guruprasad Apartment, Sun City Rd, Anand Nagar, Pune, Maharashtra 411051",
  phone: "89560 22183",
  web: "wonderlearning.in",
  email: "wonderlearningindia@gmail.com",
};

/** The six-colour band from the logo, across the top (or bottom) edge. */
function rainbow(slide, y = 0, h = 0.09, x = 0, w = W) {
  const seg = w / PUZZLE.length;
  PUZZLE.forEach((col, i) => slide.addShape("rect", { x: x + i * seg, y, w: seg + 0.01, h, fill: { color: col }, line: { color: col, width: 0 } }));
}

function logo(slide, x, y, w) {
  slide.addImage({ path: LOGO, x, y, w, h: w * LOGO_RATIO });
}

/** Footer on content slides: small logo left, page number and website right, thin rainbow at the very bottom. */
function footer(slide, pres) {
  logo(slide, 0.45, H - 0.62, 0.95);
  slide.addText(CONTACT.web, { x: W - 3.6, y: H - 0.55, w: 2.4, h: 0.3, fontFace: F.body, fontSize: 10, color: C.ink3, align: "right" });
  slide.addText(String(pres._wlPage++), { x: W - 1.15, y: H - 0.55, w: 0.7, h: 0.3, fontFace: F.body, fontSize: 10, bold: true, color: C.brand, align: "right" });
  rainbow(slide, H - 0.07, 0.07);
}

/** Title at the top of a content slide: purple heading with a short rainbow underline. */
function heading(slide, title, subtitle) {
  slide.addText(title, { x: 0.6, y: 0.35, w: W - 1.2, h: 0.75, fontFace: F.head, fontSize: 30, bold: true, color: C.brand, valign: "bottom", margin: 0 });
  rainbow(slide, 1.15, 0.06, 0.6, 1.5);
  if (subtitle) slide.addText(subtitle, { x: 0.6, y: 1.25, w: W - 1.2, h: 0.45, fontFace: F.body, fontSize: 15, color: C.ink2, margin: 0 });
  return subtitle ? 1.85 : 1.5; // where the body can start
}

function newDeck(pptxgen, o = {}) {
  F = o.brandFonts ? { ...BRAND_FONTS } : { ...SAFE_FONTS };
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.333 × 7.5 in (16:9)
  pres.author = o.author || CONTACT.company;
  pres.company = CONTACT.company;
  pres.title = o.title || "Wonder Learning";
  pres._wlPage = 2; // the title slide has no number
  pres.theme = { headFontFace: F.head, bodyFontFace: F.body };
  return pres;
}

/** Cover: purple background, big white title, logo on a white rounded card, rainbow band at the bottom. */
function titleSlide(pres, { title, subtitle, date, presenter } = {}) {
  const s = pres.addSlide();
  s.background = { color: C.brand };
  // soft circles for depth (brand2 on brand)
  s.addShape("ellipse", { x: W - 4.2, y: -1.6, w: 6, h: 6, fill: { color: C.brand2, transparency: 55 }, line: { color: C.brand2, width: 0 } });
  s.addShape("ellipse", { x: -1.8, y: H - 2.6, w: 4, h: 4, fill: { color: C.brand2, transparency: 65 }, line: { color: C.brand2, width: 0 } });
  s.addShape("roundRect", { x: 0.75, y: 0.7, w: 3.6, h: 3.6 * LOGO_RATIO + 0.5, rectRadius: 0.2, fill: { color: C.white }, line: { color: C.white } });
  logo(s, 0.95, 0.95, 3.2);
  // Long titles get smaller; hyphens inside words / years ("2027-28") don't break the line.
  const t = (title || "").replace(/(\w)-(\w)/g, "$1\u2011$2");
  const size = t.length > 48 ? 32 : t.length > 34 ? 38 : 44;
  s.addText(t, { x: 0.75, y: 2.9, w: W - 1.5, h: 1.5, fontFace: F.head, fontSize: size, bold: true, color: C.white, valign: "top", margin: 0 });
  if (subtitle) s.addText(subtitle, { x: 0.75, y: 4.45, w: W - 1.5, h: 0.8, fontFace: F.body, fontSize: 20, color: "EADCF5", valign: "top", margin: 0 });
  const meta = [presenter, date].filter(Boolean).join("  ·  ");
  if (meta) s.addText(meta, { x: 0.75, y: H - 1.25, w: W - 1.5, h: 0.4, fontFace: F.body, fontSize: 14, color: "EADCF5", margin: 0 });
  rainbow(s, H - 0.18, 0.18);
  return s;
}

/** Section divider: white slide, large number in a puzzle colour, section title in purple. */
function sectionSlide(pres, { number, title, subtitle, color } = {}) {
  const s = pres.addSlide();
  s.background = { color: C.bg };
  const col = color || PUZZLE[((Number(number) || 1) - 1) % PUZZLE.length];
  if (number != null) {
    s.addShape("ellipse", { x: 0.9, y: 2.35, w: 1.9, h: 1.9, fill: { color: col }, line: { color: col } });
    s.addText(String(number).padStart(2, "0"), { x: 0.9, y: 2.35, w: 1.9, h: 1.9, fontFace: F.head, fontSize: 44, bold: true, color: C.white, align: "center", valign: "middle" });
  }
  s.addText(title || "", { x: 3.2, y: 2.4, w: W - 4, h: 1.1, fontFace: F.head, fontSize: 38, bold: true, color: C.brand, valign: "bottom", margin: 0 });
  rainbow(s, 3.62, 0.07, 3.2, 2);
  if (subtitle) s.addText(subtitle, { x: 3.2, y: 3.8, w: W - 4, h: 0.8, fontFace: F.body, fontSize: 18, color: C.ink2, valign: "top", margin: 0 });
  footer(s, pres);
  return s;
}

/** Title + bullet points (strings, or { text, sub: [..] } for one level of sub-points). Optional image on the right. */
function contentSlide(pres, { title, subtitle, bullets = [], image, imageCaption } = {}) {
  const s = pres.addSlide();
  s.background = { color: C.white };
  const top = heading(s, title, subtitle);
  const textW = image ? 6.6 : W - 1.2;
  const runs = [];
  bullets.forEach((b, i) => {
    const t = typeof b === "string" ? { text: b } : b;
    runs.push({ text: t.text, options: { bullet: { code: "25CF" }, color: C.ink, fontSize: 20, paraSpaceAfter: 8, breakLine: true } });
    (t.sub || []).forEach((x) => runs.push({ text: x, options: { bullet: { code: "2013" }, indentLevel: 1, color: C.ink2, fontSize: 16, paraSpaceAfter: 4, breakLine: true } }));
    if (i === bullets.length - 1 && runs.length) runs[runs.length - 1].options.breakLine = false;
  });
  if (runs.length) s.addText(runs, { x: 0.6, y: top, w: textW, h: H - top - 0.9, fontFace: F.body, valign: "top", margin: 0.05 });
  if (image) {
    s.addShape("roundRect", { x: 7.55, y: top, w: 5.2, h: H - top - 1.1, rectRadius: 0.15, fill: { color: C.brandSoft }, line: { color: C.line } });
    s.addImage({ path: image, x: 7.75, y: top + 0.2, w: 4.8, h: H - top - (imageCaption ? 1.9 : 1.5), sizing: { type: "contain", w: 4.8, h: H - top - (imageCaption ? 1.9 : 1.5) } });
    if (imageCaption) s.addText(imageCaption, { x: 7.75, y: H - 1.55, w: 4.8, h: 0.35, fontFace: F.body, fontSize: 12, color: C.ink2, align: "center" });
  }
  footer(s, pres);
  return s;
}

/** Up to 6 cards in a grid, each with a puzzle-coloured top strip, heading and short text. */
function cardsSlide(pres, { title, subtitle, cards = [] } = {}) {
  const s = pres.addSlide();
  s.background = { color: C.bg };
  const top = heading(s, title, subtitle);
  const n = Math.min(cards.length, 6);
  const cols = n <= 3 ? n : n === 4 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const gap = 0.3;
  const cw = (W - 1.2 - gap * (cols - 1)) / cols;
  const ch = (H - top - 1.0 - gap * (rows - 1)) / rows;
  cards.slice(0, 6).forEach((c, i) => {
    const x = 0.6 + (i % cols) * (cw + gap);
    const y = top + Math.floor(i / cols) * (ch + gap);
    const col = c.color || PUZZLE[i % PUZZLE.length];
    s.addShape("roundRect", { x, y, w: cw, h: ch, rectRadius: 0.12, fill: { color: C.white }, line: { color: C.line, width: 1 }, shadow: { type: "outer", color: "6C2D91", opacity: 0.12, blur: 6, offset: 2, angle: 90 } });
    s.addShape("rect", { x: x + 0.25, y: y + 0.25, w: 0.9, h: 0.1, fill: { color: col }, line: { color: col } });
    s.addText(c.title || "", { x: x + 0.25, y: y + 0.45, w: cw - 0.5, h: 0.6, fontFace: F.head, fontSize: 19, bold: true, color: C.brand, valign: "top", margin: 0 });
    s.addText(c.text || "", { x: x + 0.25, y: y + 1.05, w: cw - 0.5, h: ch - 1.25, fontFace: F.body, fontSize: 14, color: C.ink, valign: "top", margin: 0 });
  });
  footer(s, pres);
  return s;
}

/** Big numbers (up to 4): value in a puzzle colour, label below. */
function statsSlide(pres, { title, subtitle, stats = [], note } = {}) {
  const s = pres.addSlide();
  s.background = { color: C.white };
  const top = heading(s, title, subtitle);
  const n = Math.min(stats.length, 4);
  const gap = 0.35;
  const cw = (W - 1.2 - gap * (n - 1)) / n;
  stats.slice(0, 4).forEach((st, i) => {
    const x = 0.6 + i * (cw + gap);
    const col = st.color || PUZZLE[i % PUZZLE.length];
    s.addShape("roundRect", { x, y: top + 0.3, w: cw, h: 2.6, rectRadius: 0.15, fill: { color: C.brandSoft }, line: { color: C.brandSoft } });
    s.addShape("rect", { x, y: top + 0.3, w: 0.12, h: 2.6, fill: { color: col }, line: { color: col } });
    s.addText(String(st.value), { x: x + 0.3, y: top + 0.55, w: cw - 0.5, h: 1.2, fontFace: F.head, fontSize: 44, bold: true, color: col === C.yellow ? C.sun : col, margin: 0 });
    s.addText(st.label || "", { x: x + 0.3, y: top + 1.75, w: cw - 0.5, h: 1.0, fontFace: F.body, fontSize: 15, color: C.ink, valign: "top", margin: 0 });
  });
  if (note) s.addText(note, { x: 0.6, y: top + 3.3, w: W - 1.2, h: 1.2, fontFace: F.body, fontSize: 16, color: C.ink2, valign: "top", margin: 0 });
  footer(s, pres);
  return s;
}

/** A table: purple header row, light lilac banding. rows = array of arrays (first row = header). */
function tableSlide(pres, { title, subtitle, rows = [], colW, note } = {}) {
  const s = pres.addSlide();
  s.background = { color: C.white };
  const top = heading(s, title, subtitle);
  const data = rows.map((r, ri) =>
    r.map((cell) => ({
      text: String(cell ?? ""),
      options: ri === 0
        ? { bold: true, color: C.white, fill: { color: C.brand }, fontFace: F.head, fontSize: 14 }
        : { color: C.ink, fill: { color: ri % 2 ? C.white : C.bg }, fontFace: F.body, fontSize: 13 },
    })),
  );
  if (data.length) s.addTable(data, { x: 0.6, y: top, w: W - 1.2, colW, border: { type: "solid", color: C.line, pt: 1 }, valign: "middle", margin: 0.08, autoPage: false });
  if (note) s.addText(note, { x: 0.6, y: H - 1.35, w: W - 1.2, h: 0.5, fontFace: F.body, fontSize: 12, color: C.ink3, margin: 0 });
  footer(s, pres);
  return s;
}

/** Two columns side by side (e.g. Before / After, Class Connect / Home Connect): each { heading, bullets[], color }. */
function twoColumnSlide(pres, { title, subtitle, left = {}, right = {} } = {}) {
  const s = pres.addSlide();
  s.background = { color: C.white };
  const top = heading(s, title, subtitle);
  const cw = (W - 1.2 - 0.4) / 2;
  [left, right].forEach((col, i) => {
    const x = 0.6 + i * (cw + 0.4);
    const color = col.color || (i ? C.blue : C.orange);
    s.addShape("roundRect", { x, y: top, w: cw, h: H - top - 1.05, rectRadius: 0.12, fill: { color: C.bg }, line: { color: C.line } });
    s.addShape("rect", { x, y: top, w: cw, h: 0.65, fill: { color }, line: { color } });
    s.addText(col.heading || "", { x: x + 0.25, y: top, w: cw - 0.5, h: 0.65, fontFace: F.head, fontSize: 18, bold: true, color: C.white, valign: "middle", margin: 0 });
    const runs = (col.bullets || []).map((b, j, a) => ({ text: b, options: { bullet: { code: "25CF" }, color: C.ink, fontSize: 16, paraSpaceAfter: 6, breakLine: j < a.length - 1 } }));
    if (runs.length) s.addText(runs, { x: x + 0.25, y: top + 0.85, w: cw - 0.5, h: H - top - 2.1, fontFace: F.body, valign: "top", margin: 0 });
  });
  footer(s, pres);
  return s;
}

/** Closing: purple, "Thank you", contact details, logo card. */
function closingSlide(pres, { title = "Thank you", subtitle, contact = true } = {}) {
  const s = pres.addSlide();
  s.background = { color: C.brand };
  s.addShape("ellipse", { x: W - 5, y: H - 4.2, w: 6.5, h: 6.5, fill: { color: C.brand2, transparency: 55 }, line: { color: C.brand2, width: 0 } });
  s.addText(title, { x: 0.75, y: 1.4, w: W - 1.5, h: 1.2, fontFace: F.head, fontSize: 48, bold: true, color: C.white, margin: 0 });
  if (subtitle) s.addText(subtitle, { x: 0.75, y: 2.65, w: W - 1.5, h: 0.7, fontFace: F.body, fontSize: 20, color: "EADCF5", margin: 0 });
  if (contact) {
    s.addText(
      [
        { text: CONTACT.company, options: { bold: true, breakLine: true } },
        { text: CONTACT.address, options: { breakLine: true } },
        { text: `Phone ${CONTACT.phone}  ·  ${CONTACT.web}  ·  ${CONTACT.email}` },
      ],
      { x: 0.75, y: 3.9, w: 8.2, h: 1.4, fontFace: F.body, fontSize: 15, color: C.white, valign: "top", margin: 0, paraSpaceAfter: 4 },
    );
  }
  s.addShape("roundRect", { x: W - 4.35, y: 0.7, w: 3.6, h: 3.6 * LOGO_RATIO + 0.5, rectRadius: 0.2, fill: { color: C.white }, line: { color: C.white } });
  logo(s, W - 4.15, 0.95, 3.2);
  rainbow(s, H - 0.18, 0.18);
  return s;
}

/** Chart colours for pptxgenjs charts: chartColors: wl.chartColors(n). */
const chartColors = (n = 6) => Array.from({ length: n }, (_, i) => [C.brand, C.orange, C.blue, C.green, C.red, C.yellow][i % 6]);
/** Base options for a branded chart; spread into addChart options. */
const chartOptions = () => ({
  chartColors: chartColors(),
  catAxisLabelFontFace: F.body,
  valAxisLabelFontFace: F.body,
  catAxisLabelColor: C.ink2,
  valAxisLabelColor: C.ink2,
  valGridLine: { color: C.line, size: 0.75 },
  legendFontFace: F.body,
  legendColor: C.ink2,
  dataLabelColor: C.ink,
  titleFontFace: F.head,
  titleColor: C.brand,
});

module.exports = {
  C,
  PUZZLE,
  get F() {
    return F;
  },
  W,
  H,
  LOGO,
  LOGO_RATIO,
  CONTACT,
  newDeck,
  titleSlide,
  sectionSlide,
  contentSlide,
  cardsSlide,
  statsSlide,
  tableSlide,
  twoColumnSlide,
  closingSlide,
  heading,
  footer,
  rainbow,
  logo,
  chartColors,
  chartOptions,
};
