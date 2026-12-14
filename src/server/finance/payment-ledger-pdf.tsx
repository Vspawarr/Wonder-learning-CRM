// R67: School Payment Ledger | Account Statement PDF, laid out like the owner's Word
// format (landscape, blue company name, "To," block, payments table, totals, note,
// remarks and signatory) with the Wonder Learning logo added at the top left.
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { LOGO_JPG, LOGO_RATIO } from "./logo-image";
import "../quotation/pdf"; // registers the Rupee font
import type { PaymentLedgerRow } from "./payment-ledger";

export type PaymentLedgerPdfData = {
  date: string;
  period: string;
  schoolName: string;
  addressLines: string[];
  contact: string;
  rows: PaymentLedgerRow[];
  poValue: number;
  credited: number;
  received: number;
  outstanding: number;
  companyLines: string[];
  signatory: string;
};

const BLUE = "#1F4FA0";
const HEAD_BG = "#DCE6F4";
const LINE = "#5F6F8A";

const s = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, color: "#111111", paddingTop: 26, paddingBottom: 30, paddingHorizontal: 36 },
  head: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  company: { flexGrow: 1, alignItems: "center" },
  companyName: { fontFamily: "Helvetica-Bold", fontSize: 17, color: BLUE, marginBottom: 3 },
  address: { fontSize: 9.5, textAlign: "center", lineHeight: 1.35 },
  title: {
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 5,
    borderTopWidth: 1.2,
    borderBottomWidth: 1.2,
    borderColor: BLUE,
    marginBottom: 10,
  },
  toRow: { flexDirection: "row", marginBottom: 10 },
  bold: { fontFamily: "Helvetica-Bold" },
  table: { borderWidth: 0.8, borderColor: LINE },
  tr: { flexDirection: "row", borderBottomWidth: 0.6, borderColor: LINE },
  box: { borderRightWidth: 0.6, borderColor: LINE, paddingHorizontal: 5, justifyContent: "center" },
  th: { fontFamily: "Helvetica-Bold", fontSize: 9.5, paddingVertical: 5, textAlign: "center" },
  td: { fontSize: 9.5, paddingVertical: 4 },
  totals: { alignSelf: "flex-end", marginTop: 8, width: 330 },
  totRow: { flexDirection: "row", paddingVertical: 2.5 },
  totLabel: { width: 200, textAlign: "right", fontFamily: "Helvetica-Bold", color: BLUE, paddingRight: 10 },
  totValue: { width: 120, textAlign: "right", fontFamily: "Helvetica-Bold" },
  fill: { borderBottomWidth: 0.6, borderColor: "#333333", flexGrow: 1, marginLeft: 6 },
});

const COLS = [
  { key: "sr", header: "Sr. No.", width: 50, align: "center" as const },
  { key: "po", header: "PO No.", width: 130, align: "left" as const },
  { key: "date", header: "Payment Date", width: 95, align: "center" as const },
  { key: "mode", header: "Payment Mode", width: 115, align: "left" as const },
  { key: "ref", header: "Cheque No. / UPI Transaction ID", width: 200, align: "left" as const },
  { key: "amt", header: "Amount Received", width: 0, align: "right" as const },
];

const fmt = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const R = ({ n }: { n: number }) => (
  <>
    <Text style={{ fontFamily: "Rupee" }}>₹</Text> {fmt(n)}
  </>
);
const cell = (w: number) => (w ? { width: w } : { flexGrow: 1, flexBasis: 0, borderRightWidth: 0 });
/** A table cell: the border sits on a View (react-pdf draws Text borders unreliably). */
const Cell = ({ w, align, head, children }: { w: number; align: "left" | "center" | "right"; head?: boolean; children: React.ReactNode }) => (
  <View style={[s.box, cell(w)]}>
    <Text style={[head ? s.th : s.td, { textAlign: head ? "center" : align }]}>{children}</Text>
  </View>
);

export function PaymentLedgerDocument({ d }: { d: PaymentLedgerPdfData }) {
  const logoW = 120;
  return (
    <Document title={`Payment Ledger – ${d.schoolName}`} author="Wonder Learning India Pvt. Ltd." creator="Wonder Learning CRM">
      <Page size="A4" orientation="landscape" style={s.page} wrap>
        <View style={s.head}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt */}
          <Image src={LOGO_JPG} style={{ width: logoW, height: logoW * LOGO_RATIO }} />
          <View style={s.company}>
            <Text style={s.companyName}>WONDER LEARNING INDIA PVT. LTD.</Text>
            <Text style={s.address}>{d.companyLines.join(" ")}</Text>
          </View>
          {/* Same width as the logo so the company name stays centred on the page. */}
          <View style={{ width: logoW }} />
        </View>
        <Text style={s.title}>SCHOOL PAYMENT LEDGER | ACCOUNT STATEMENT</Text>

        <View style={s.toRow}>
          <View style={{ flexGrow: 1 }}>
            <Text style={[s.bold, { marginBottom: 3 }]}>To,</Text>
            <Text style={[s.bold, { fontSize: 11, marginBottom: 2 }]}>{d.schoolName}</Text>
            {d.addressLines.map((l, i) => (
              <Text key={i} style={{ marginBottom: 1.5 }}>
                {l}
              </Text>
            ))}
            <Text style={{ marginTop: 2 }}>
              <Text style={s.bold}>Contact No : </Text>
              {d.contact}
            </Text>
          </View>
          <View style={{ width: 230, alignItems: "flex-end" }}>
            <Text>
              <Text style={s.bold}>Date : </Text>
              {d.date}
            </Text>
            <Text style={{ marginTop: 4, fontSize: 9, color: "#444444" }}>Period : {d.period}</Text>
          </View>
        </View>

        <View style={s.table}>
          <View style={[s.tr, { backgroundColor: HEAD_BG }]} fixed>
            {COLS.map((c) => (
              <Cell key={c.key} w={c.width} align={c.align} head>
                {c.key === "amt" ? (
                  <>
                    {c.header} (<Text style={{ fontFamily: "Rupee" }}>₹</Text>)
                  </>
                ) : (
                  c.header
                )}
              </Cell>
            ))}
          </View>
          {d.rows.length ? (
            d.rows.map((r, n) => (
              <View key={n} style={[s.tr, n === d.rows.length - 1 ? { borderBottomWidth: 0 } : {}]} wrap={false}>
                {[String(n + 1), r.po, r.date, r.mode, r.reference, fmt(r.amount)].map((v, i) => (
                  <Cell key={i} w={COLS[i].width} align={COLS[i].align}>
                    {v}
                  </Cell>
                ))}
              </View>
            ))
          ) : (
            <Text style={[s.td, { textAlign: "center", paddingVertical: 10, color: "#555555" }]}>No payment received in this period.</Text>
          )}
        </View>

        <View style={s.totals} wrap={false}>
          <View style={s.totRow}>
            <Text style={s.totLabel}>Total PO Value :</Text>
            <Text style={s.totValue}>
              <R n={d.poValue} />
            </Text>
          </View>
          {d.credited > 0 ? (
            <View style={s.totRow}>
              <Text style={s.totLabel}>Less: Credit Notes :</Text>
              <Text style={s.totValue}>
                <R n={d.credited} />
              </Text>
            </View>
          ) : null}
          <View style={s.totRow}>
            <Text style={s.totLabel}>Total Payment Received :</Text>
            <Text style={s.totValue}>
              <R n={d.received} />
            </Text>
          </View>
          <View style={[s.totRow, { borderTopWidth: 0.8, borderColor: BLUE, marginTop: 2, paddingTop: 4 }]}>
            <Text style={s.totLabel}>Total Outstanding :</Text>
            <Text style={s.totValue}>
              <R n={d.outstanding} />
            </Text>
          </View>
        </View>

        <View wrap={false}>
          <Text style={{ fontFamily: "Helvetica-Oblique", fontSize: 9.5, marginTop: 12 }}>
            <Text style={{ fontFamily: "Helvetica-BoldOblique" }}>Note: </Text>
            Kindly verify the above account statement and inform Wonder Learning India Pvt. Ltd. of any discrepancy.
          </Text>
          <View style={{ flexDirection: "row", alignItems: "flex-end", marginTop: 14, width: 520 }}>
            <Text style={s.bold}>Remarks if Any :</Text>
            <View style={s.fill} />
          </View>
          <View style={{ alignItems: "flex-end", marginTop: 18 }}>
            <View style={{ alignItems: "center", width: 230 }}>
              <Text style={s.bold}>For Wonder Learning India Pvt. Ltd.</Text>
              <Text style={{ fontFamily: "Helvetica-Oblique", marginTop: 26 }}>{d.signatory}</Text>
              <View style={{ borderTopWidth: 0.6, borderColor: "#333333", width: 180, marginTop: 2, paddingTop: 2, alignItems: "center" }}>
                <Text>Authorized Signatory</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}

export async function renderPaymentLedgerPdf(d: PaymentLedgerPdfData): Promise<Buffer> {
  return renderToBuffer(<PaymentLedgerDocument d={d} />);
}
