// The quotation PDF, laid out to match Wonder Learning's quotation format
// (US Letter; positions measured from the original). Page 1: quotation;
// page 2: only the quoted kits' components and other quoted lines (R49; the Settings text
// only when there are no lines, e.g. the sample);
// page 3: terms & payment schedule.
import { Document, Font, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";
import { FOOTER_JPG, HEADER_JPG } from "./brand-images";
import { RUPEE_FONT } from "./rupee-font";
import { KitPage } from "../products/checklist-pdf";

Font.register({ family: "Rupee", src: RUPEE_FONT });
import type { KitSection, QuotationContent } from "./content";

export type QuotationPdfData = {
  number: string;
  date: string; // DD-MM-YYYY
  validityDays: number;
  toLine: string;
  schoolName: string;
  address: string | null;
  preparedBy: string;
  preparedByMobile: string | null;
  /** parts (R71): a kit with add-ons, broken down into the kit and each add-on (MRP and price), printed under the line. */
  /** qty (R73): number of kits; the total is kits × price when given. */
  items: { description: string; mrp: number; price: number; qty?: number | null; parts?: { name: string; mrp: number; price: number }[] }[];
  content: QuotationContent;
  /** R49: the kits this quotation quotes, as changed for the school (removed items left out). */
  kits?: { name: string; color: string | null; contents: KitSection[] }[];
  /** R49: the other quoted lines (not kits), listed after the kits. */
  others?: string[];
  /** R68: support services ticked for the school: printed with their MRP, price "Nil". */
  services?: { name: string; mrp: number }[];
};

const PURPLE = "#6C2D91";
const HEADER_H = (612 * 512) / 2550; // header artwork keeps its aspect ratio across the page width
const FOOTER_W = 284;
const FOOTER_H = (FOOTER_W * 621) / 2471;
const TOP_BAND_W = 298;
const TOP_BAND_H = (TOP_BAND_W * 621) / 2471;

const s = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10.5, color: "#222222", paddingBottom: FOOTER_H + 16 },
  pagePlain: { fontFamily: "Helvetica", fontSize: 10.5, color: "#222222", paddingBottom: 36 },
  header: { position: "relative", width: 612, height: HEADER_H },
  headerImg: { position: "absolute", top: 0, left: 0, width: 612, height: HEADER_H },
  titleBox: { position: "absolute", top: 0, height: 107, justifyContent: "center" },
  title: { color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 18, letterSpacing: 0.4, lineHeight: 1.3 },
  footer: { position: "absolute", left: 275, bottom: 0, width: FOOTER_W, height: FOOTER_H },
  footerTop: { position: "relative", marginLeft: 262, width: TOP_BAND_W, height: TOP_BAND_H },
  footerText: { position: "absolute", right: 6, bottom: 7, color: "#FFFFFF", fontSize: 8.2, textAlign: "right", lineHeight: 1.25 },
  bold: { fontFamily: "Helvetica-Bold" },
  // page 1
  addressRow: { flexDirection: "row", marginTop: 34, marginHorizontal: 69 },
  toCol: { width: 288 },
  line: { marginBottom: 4 },
  metaCol: { flexGrow: 1 },
  table: { marginTop: 26, marginHorizontal: 69 },
  tr: { flexDirection: "row", minHeight: 27.5, alignItems: "center", borderBottomWidth: 0.6, borderBottomColor: "#DDDDDD" },
  trHead: { backgroundColor: "#EFEFEF" },
  trAlt: { backgroundColor: "#EBEBEB" },
  cNo: { width: 59, paddingLeft: 6 },
  cDesc: { width: 207, paddingRight: 8 },
  cMrp: { width: 105 },
  cPrice: { width: 105 },
  termsBox: { flexDirection: "row", marginTop: 28, marginHorizontal: 61, borderWidth: 0.8, borderColor: "#000000", minHeight: 104 },
  termsLeft: { width: 328, borderRightWidth: 0.8, borderRightColor: "#000000", padding: 10 },
  termsRight: { flexGrow: 1, padding: 10, alignItems: "center" },
  boxTitle: { fontFamily: "Helvetica-Bold", fontSize: 12, textDecoration: "underline", textAlign: "center", marginBottom: 6 },
  numbered: { flexDirection: "row", marginBottom: 5 },
  // page 2
  kitCols: { flexDirection: "row", marginTop: 26, marginHorizontal: 69 },
  kitCol: { width: 237 },
  kitColRight: { width: 237, marginLeft: 2, alignItems: "flex-end" },
  pillL: { backgroundColor: PURPLE, color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 10, paddingVertical: 5, paddingLeft: 10, paddingRight: 14, borderTopRightRadius: 12, borderBottomRightRadius: 12, marginTop: 10, marginBottom: 8 },
  pillR: { backgroundColor: PURPLE, color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 10, paddingVertical: 5, paddingLeft: 14, paddingRight: 10, borderTopLeftRadius: 12, borderBottomLeftRadius: 12, marginTop: 10, marginBottom: 8 },
  kitBar: { color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 12, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14, marginTop: 14 },
  bullet: { flexDirection: "row", marginBottom: 5.5 },
  bulletDot: { width: 12, paddingLeft: 3 },
  // page 3
  p3Body: { marginHorizontal: 54 },
  pillWide: { alignSelf: "flex-start", backgroundColor: PURPLE, color: "#FFFFFF", fontFamily: "Helvetica-Bold", fontSize: 12, paddingVertical: 6, paddingLeft: 14, paddingRight: 40, borderTopRightRadius: 16, borderBottomRightRadius: 16, marginTop: 14, marginBottom: 8 },
  red: { color: "#E0141E" },
  noteTitle: { fontSize: 8, textDecoration: "underline", marginTop: 6, marginLeft: -17 },
  note: { fontSize: 8, flexDirection: "row", marginBottom: 1.5, marginLeft: -12 },
});

/** "**bold**" segments inside a line. */
function Rich({ text }: { text: string }) {
  const parts = text.split("**");
  return (
    <>
      {parts.map((p, i) => (
        <Text key={i} style={i % 2 ? s.bold : undefined}>
          {p}
        </Text>
      ))}
    </>
  );
}

// The original right-aligns single-line titles to x≈561pt and centres the
// three-line page 2 title on x≈442pt.
export function Header({ title, align }: { title: string; align: "right" | "center" }) {
  const box = align === "right" ? { left: 300, width: 261, alignItems: "flex-end" as const } : { left: 319, width: 246, alignItems: "center" as const };
  return (
    <View style={s.header}>
      {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
      <Image src={HEADER_JPG} style={s.headerImg} />
      <View style={[s.titleBox, box]}>
        <Text style={[s.title, { textAlign: align }]}>{title}</Text>
      </View>
    </View>
  );
}

export function FooterBand({ lines }: { lines: string[] }) {
  return (
    <View style={s.footer} fixed>
      {/* eslint-disable-next-line jsx-a11y/alt-text */}
      <Image src={FOOTER_JPG} style={{ width: FOOTER_W, height: FOOTER_H }} />
      <Text style={s.footerText}>{lines.join("\n")}</Text>
    </View>
  );
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** ₹ in the rupee font, digits in Helvetica, e.g. ₹3700.00 (same digits as the original format). */
export function Money({ n }: { n: number }) {
  return (
    <>
      <Text style={{ fontFamily: "Rupee" }}>₹</Text>
      {n.toFixed(2)}
    </>
  );
}

function Bullets({ items, style, compact }: { items: string[]; style?: Style; compact?: boolean }) {
  return (
    <View style={style}>
      {items.map((t, i) => (
        <View key={i} style={[s.bullet, compact ? { marginBottom: 3 } : {}]} wrap={false}>
          <Text style={s.bulletDot}>•</Text>
          <Text style={{ flex: 1 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

function KitColumn({ sections, right, compact }: { sections: KitSection[]; right?: boolean; compact?: boolean }) {
  return (
    <View style={right ? s.kitColRight : s.kitCol}>
      {sections.map((sec, i) => (
        <View key={i} style={{ width: "100%", alignItems: right ? "flex-end" : "flex-start" }} wrap={false}>
          <Text style={[right ? s.pillR : s.pillL, compact ? { marginTop: 7, marginBottom: 5 } : {}]}>{sec.title}</Text>
          <Bullets items={sec.items} compact={compact} style={{ width: right ? 205 : "100%", alignSelf: right ? "flex-end" : "flex-start" }} />
        </View>
      ))}
    </View>
  );
}

type KitBlock =
  | { kind: "kit"; name: string; color: string | null; left: KitSection[]; right: KitSection[] }
  | { kind: "others"; items: string[] }
  | { kind: "services"; items: string[] };

// Rough heights in points, enough to keep each kit whole on a page.
const groupH = (g: KitSection) => 29 + g.items.length * 15.5;
const PAGE_ROOM = 590;

/** Each quoted kit split into two balanced columns, packed onto as many page-2 pages as needed. */
export function kitPages(kits: NonNullable<QuotationPdfData["kits"]>, others: string[], services: string[] = []): KitBlock[][] {
  const blocks: { b: KitBlock; h: number }[] = kits.map((k) => {
    const total = k.contents.reduce((t, g) => t + groupH(g), 0);
    const left: KitSection[] = [];
    const right: KitSection[] = [];
    let lh = 0;
    for (const g of k.contents) {
      if (lh < total / 2) {
        left.push(g);
        lh += groupH(g);
      } else right.push(g);
    }
    return { b: { kind: "kit", name: k.name, color: k.color, left, right }, h: 44 + Math.max(lh, total - lh) };
  });
  if (others.length) blocks.push({ b: { kind: "others", items: others }, h: 37 + others.length * 15.5 });
  if (services.length) blocks.push({ b: { kind: "services", items: services }, h: 37 + services.length * 15.5 });
  const pages: KitBlock[][] = [];
  let room = 0;
  for (const { b, h } of blocks) {
    if (!pages.length || h > room) {
      pages.push([]);
      room = PAGE_ROOM;
    }
    pages[pages.length - 1].push(b);
    room -= h;
  }
  return pages;
}

export function QuotationDocument({ d }: { d: QuotationPdfData }) {
  const c = d.content;
  // R73: with the number of kits, the table adds Kits and Amount columns (same overall width).
  const hasQty = d.items.some((it) => it.qty);
  const col = hasQty
    ? { no: { width: 30, paddingLeft: 6 }, desc: { width: 166, paddingRight: 6 }, mrp: { width: 68 }, price: { width: 68 }, qty: { width: 40 }, amt: { width: 102 } }
    : { no: s.cNo, desc: s.cDesc, mrp: s.cMrp, price: s.cPrice, qty: {}, amt: {} };
  return (
    <Document title={`Quotation ${d.number}`} author="Wonder Learning India Pvt. Ltd." creator="Wonder Learning CRM">
      {/* Page 1 — quotation */}
      <Page size="LETTER" style={s.page}>
        <Header title="QUOTATION" align="right" />
        <View style={s.addressRow}>
          <View style={s.toCol}>
            <Text style={[s.bold, s.line]}>To,</Text>
            <Text style={s.line}>{d.toLine},</Text>
            <Text style={s.line}> </Text>
            <Text style={[s.bold, s.line]}>{d.schoolName}</Text>
            {d.address ? <Text>{d.address}</Text> : null}
          </View>
          <View style={s.metaCol}>
            <Text style={s.line}>
              <Text style={s.bold}>Date: </Text>
              {d.date}
            </Text>
            <Text style={s.line}>
              <Text style={s.bold}>Quotation No.: </Text>
              {d.number}
            </Text>
            <Text style={s.line}>
              <Text style={s.bold}>Prepared By: </Text>
              {d.preparedBy}
            </Text>
            <Text>
              <Text style={s.bold}>Validity: </Text>
              {d.validityDays} {d.validityDays === 1 ? "Day" : "Days"}
            </Text>
          </View>
        </View>

        <View style={s.table}>
          <View style={[s.tr, s.trHead]} fixed>
            <Text style={[col.no, s.bold]}>No.</Text>
            <Text style={[col.desc, s.bold]}>Description</Text>
            <Text style={[col.mrp, s.bold]}>MRP</Text>
            <Text style={[col.price, s.bold]}>Price{hasQty ? " / kit" : ""}</Text>
            {hasQty ? <Text style={[col.qty, s.bold]}>Kits</Text> : null}
            {hasQty ? <Text style={[col.amt, s.bold]}>Amount</Text> : null}
          </View>
          {d.items.map((it, i) => (
            <View key={i} style={[{ borderBottomWidth: 0.6, borderBottomColor: "#DDDDDD" }, i % 2 ? s.trAlt : {}]} wrap={false}>
              <View style={{ flexDirection: "row", minHeight: 27.5, alignItems: "center" }}>
                <Text style={col.no}>{i + 1}</Text>
                <Text style={col.desc}>{it.description}</Text>
                <Text style={col.mrp}>
                  <Money n={it.mrp} />
                </Text>
                <Text style={col.price}>
                  <Money n={it.price} />
                </Text>
                {hasQty ? <Text style={col.qty}>{it.qty ?? ""}</Text> : null}
                {hasQty ? <Text style={col.amt}>{it.qty ? <Money n={r2(it.qty * it.price)} /> : ""}</Text> : null}
              </View>
              {it.parts?.map((pt, j) => (
                <View key={j} style={{ flexDirection: "row", fontSize: 8.6, color: "#555555", marginBottom: j === it.parts!.length - 1 ? 6 : 1.5 }}>
                  <Text style={col.no} />
                  <Text style={[col.desc, { paddingLeft: 8 }]}>{pt.name}</Text>
                  <Text style={col.mrp}>
                    <Money n={pt.mrp} />
                  </Text>
                  <Text style={col.price}>
                    <Money n={pt.price} />
                  </Text>
                </View>
              ))}
            </View>
          ))}
          {/* R72 / R73: total quote price: kits × price when the number of kits is given, else the lines' prices added. */}
          {d.items.length ? (
            <View style={[s.tr, { backgroundColor: "#F3EAF8", borderBottomColor: PURPLE }]} wrap={false}>
              <Text style={col.no} />
              <Text style={[col.desc, s.bold]}>{hasQty ? "Total quote value" : "Total"}</Text>
              {hasQty ? (
                <>
                  <Text style={col.mrp} />
                  <Text style={col.price} />
                  <Text style={[col.qty, s.bold]}>{d.items.reduce((t, it) => t + (it.qty ?? 0), 0)}</Text>
                  <Text style={[col.amt, s.bold, { color: PURPLE }]}>
                    <Money n={r2(d.items.reduce((t, it) => t + (it.qty ?? 0) * it.price, 0))} />
                  </Text>
                </>
              ) : (
                <>
                  <Text style={[col.mrp, s.bold]}>
                    <Money n={r2(d.items.reduce((t, it) => t + it.mrp, 0))} />
                  </Text>
                  <Text style={[col.price, s.bold, { color: PURPLE }]}>
                    <Money n={r2(d.items.reduce((t, it) => t + it.price, 0))} />
                  </Text>
                </>
              )}
            </View>
          ) : null}
          {d.services?.length ? (
            <View style={[s.tr, s.trHead]} wrap={false}>
              <Text style={col.no} />
              <Text style={[s.bold, { width: 417 }]}>Support &amp; Services (complimentary)</Text>
            </View>
          ) : null}
          {(d.services ?? []).map((sv, i) => (
            <View key={`s${i}`} style={(d.items.length + i) % 2 ? [s.tr, s.trAlt] : s.tr} wrap={false}>
              <Text style={col.no}>{d.items.length + i + 1}</Text>
              <Text style={col.desc}>{sv.name}</Text>
              <Text style={col.mrp}>{sv.mrp ? <Money n={sv.mrp} /> : "—"}</Text>
              <Text style={col.price}>Nil</Text>
              {hasQty ? <Text style={col.qty} /> : null}
              {hasQty ? <Text style={col.amt}>Nil</Text> : null}
            </View>
          ))}
        </View>

        <View style={s.termsBox} wrap={false}>
          <View style={s.termsLeft}>
            <Text style={s.boxTitle}>Terms and Conditions</Text>
            {c.quoteTerms.map((t, i) => (
              <View key={i} style={s.numbered}>
                <Text style={{ width: 13 }}>{i + 1}.</Text>
                <Text style={{ flex: 1 }}>{t}</Text>
              </View>
            ))}
          </View>
          <View style={s.termsRight}>
            <Text style={s.boxTitle}>Authorized signatory &amp; seal</Text>
          </View>
        </View>
        <FooterBand lines={c.footerLines} />
      </Page>

      {/* Page 2 — R72: the checklist of every quoted kit (compulsory items + ticked add-ons), then other quoted
          lines and the support services; the Settings text only when nothing is quoted. */}
      {(d.kits ?? []).map((k, i) => (
        <KitPage key={`k${i}`} kit={k} ticks />
      ))}
      {d.others?.length || d.services?.length ? (
        kitPages([], d.others ?? [], (d.services ?? []).map((x) => x.name)).map((pg, i) => (
          <Page key={i} size="LETTER" style={s.pagePlain}>
            <Header title={"KIT COMPONENTS\n&\nSERVICES"} align="center" />
            <View style={{ marginTop: 12 }}>
              {pg.map((b, j) => (
                <View key={j} style={[s.kitCols, { marginTop: 8 }]} wrap={false}>
                  <KitColumn
                    sections={[{ title: b.kind === "services" ? "Support & Services" : d.kits?.length ? "Also quoted" : "Quoted items", items: b.kind === "kit" ? [] : b.items }]}
                    compact
                  />
                </View>
              ))}
            </View>
          </Page>
        ))
      ) : null}
      {!d.kits?.length && !d.others?.length && !d.services?.length ? (
        <Page size="LETTER" style={s.pagePlain}>
          <Header title={"KIT COMPONENTS\n&\nSERVICES"} align="center" />
          <View style={s.kitCols}>
            <KitColumn sections={c.kitLeft} />
            <KitColumn sections={c.kitRight} right />
          </View>
        </Page>
      ) : null}

      {/* Page 3 — terms & payment schedule */}
      <Page size="LETTER" style={s.page}>
        <View style={s.footerTop}>
          {/* eslint-disable-next-line jsx-a11y/alt-text */}
          <Image src={FOOTER_JPG} style={{ width: TOP_BAND_W, height: TOP_BAND_H }} />
          <Text style={s.footerText}>{c.footerLines.join("\n")}</Text>
        </View>
        <Header title="TERMS & CONDITIONS" align="right" />
        <View style={s.p3Body}>
          <Text style={s.pillWide}>Terms &amp; Conditions</Text>
          {c.terms.map((t, i) => {
            const red = t.startsWith("!");
            return (
              <View key={i} style={[s.bullet, { marginLeft: 18 }]} wrap={false}>
                <Text style={[s.bulletDot, red ? s.red : {}]}>•</Text>
                <Text style={[{ flex: 1 }, red ? s.red : {}]}>
                  <Rich text={red ? t.slice(1).trim() : t} />
                </Text>
              </View>
            );
          })}

          <Text style={s.pillWide}>Payment Schedules</Text>
          {c.payment.map((t, i) => (
            <View key={i} style={[s.numbered, s.bold, { marginLeft: 18 }]} wrap={false}>
              <Text style={{ width: 14 }}>{i + 1}.</Text>
              <Text style={{ flex: 1 }}>{t}</Text>
            </View>
          ))}

          {c.notes.length ? (
            <View wrap={false}>
              <Text style={s.noteTitle}>Note</Text>
              {c.notes.map((t, i) => (
                <View key={i} style={s.note}>
                  <Text style={{ width: 10, paddingLeft: 2 }}>•</Text>
                  <Text style={{ flex: 1 }}>{t}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={{ marginTop: 14 }} wrap={false}>
            {c.closing.map((t, i) => (
              <Text key={i} style={s.line}>
                {t}
              </Text>
            ))}
            <Text style={{ marginTop: 10 }}>Yours truly,</Text>
            <Text style={[s.line, { marginTop: 10 }]}>{c.company}</Text>
            <Text style={s.line}>{d.preparedBy}</Text>
            {d.preparedByMobile ? <Text>{d.preparedByMobile}</Text> : null}
          </View>
        </View>
        <FooterBand lines={c.footerLines} />
      </Page>
    </Document>
  );
}

export async function renderQuotationPdf(d: QuotationPdfData): Promise<Buffer> {
  return renderToBuffer(<QuotationDocument d={d} />);
}
