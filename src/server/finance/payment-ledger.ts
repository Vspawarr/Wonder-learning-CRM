// R67: the School Payment Ledger | Account Statement in the owner's own format
// (Wonder_Learning_School_Payment_Ledger_One_Page.docx) with the company logo added.
// One row per payment received; under it Total PO Value, Total Payment Received and
// Total Outstanding. It is the PDF the client ledger's "PDF" button gives (Excel stays
// the detailed debit/credit ledger).
import { db } from "@/lib/db";
import { fromDbDate, todayIST, toDbDate } from "@/lib/dates";
import { CHEQUE_MODES } from "@/lib/constants";
import type { SessionUser } from "@/lib/permissions";
import { clientScope } from "../access";
import { NotFoundError } from "../errors";
import { getDocumentSettings } from "../documents";
import { COUNTED_WHERE, r2, totals } from "./money";
import type { LedgerPeriod } from "./ledger";
import { renderPaymentLedgerPdf, type PaymentLedgerPdfData } from "./payment-ledger-pdf";

const dmy = (s: string) => s.split("-").reverse().join("/");

export type PaymentLedgerRow = { date: string; po: string; mode: string; reference: string; amount: number };

/**
 * The statement's numbers. Orders in it: every order that is not cancelled, dated up to the
 * period's end, and either dated in the period or with money received in it (so a payment is
 * never shown without its PO). Rows: every counted payment on those orders up to the period's
 * end. Outstanding = PO value (incl. GST) − credit notes − received, as on the receipt.
 */
export async function paymentLedger(user: SessionUser, clientId: string, period: LedgerPeriod) {
  const client = await db.client.findFirst({
    where: { id: clientId, ...clientScope(user) },
    select: { id: true, schoolName: true, address: true, area: true, city: true, state: true, mobile: true },
  });
  if (!client) throw new NotFoundError("Client");
  const from = toDbDate(period.from);
  const to = toDbDate(period.to);
  const paidIn = { ...COUNTED_WHERE, date: { gte: from, lte: to } };
  const orders = await db.salesOrder.findMany({
    where: {
      clientId,
      status: { not: "CANCELLED" },
      date: { lte: to },
      OR: [{ date: { gte: from } }, { advances: { some: paidIn } }, { invoices: { some: { payments: { some: paidIn } } } }],
    },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    select: { id: true, number: true, poNumber: true, items: { select: { qty: true, price: true, gstRate: true } } },
  });
  const ids = orders.map((o) => o.id);
  const [payments, credits] = await Promise.all([
    db.payment.findMany({
      where: { clientId, ...COUNTED_WHERE, date: { lte: to }, OR: [{ salesOrderId: { in: ids } }, { invoice: { salesOrderId: { in: ids } } }] },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
      select: {
        date: true,
        mode: true,
        reference: true,
        amount: true,
        salesOrder: { select: { number: true, poNumber: true } },
        invoice: { select: { salesOrder: { select: { number: true, poNumber: true } } } },
      },
    }),
    db.creditNote.aggregate({ where: { clientId, date: { lte: to }, invoice: { salesOrderId: { in: ids } } }, _sum: { amount: true } }),
  ]);
  const rows: PaymentLedgerRow[] = payments.map((p) => {
    const so = p.salesOrder ?? p.invoice?.salesOrder;
    return {
      date: dmy(fromDbDate(p.date)),
      po: so?.poNumber || so?.number || "—",
      mode: CHEQUE_MODES.includes(p.mode) ? p.mode.replace(/ \(.*\)$/, "") : p.mode,
      reference: p.reference ?? "—",
      amount: Number(p.amount),
    };
  });
  const poValue = r2(orders.reduce((s, o) => s + totals(o.items.map((i) => ({ qty: i.qty, price: Number(i.price), gstRate: Number(i.gstRate) }))).total, 0));
  const credited = r2(Number(credits._sum.amount ?? 0));
  const received = r2(rows.reduce((s, r) => s + r.amount, 0));
  return {
    client,
    period,
    rows,
    poValue,
    credited,
    received,
    outstanding: r2(poValue - credited - received),
  };
}

export async function paymentLedgerPdf(user: SessionUser, clientId: string, period: LedgerPeriod) {
  const l = await paymentLedger(user, clientId, period);
  const docs = await getDocumentSettings();
  const c = l.client;
  const data: PaymentLedgerPdfData = {
    date: dmy(todayIST()),
    period: `${period.label} (${dmy(period.from)} – ${dmy(period.to)})`,
    schoolName: c.schoolName,
    addressLines: [c.address, [c.area, c.city].filter(Boolean).join(", "), c.state].filter((x): x is string => !!x && !!x.trim()),
    contact: c.mobile,
    rows: l.rows,
    poValue: l.poValue,
    credited: l.credited,
    received: l.received,
    outstanding: l.outstanding,
    companyLines: docs.receiptLines,
    signatory: docs.signatory,
  };
  const safe = c.schoolName.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return { pdf: await renderPaymentLedgerPdf(data), fileName: `Payment-Ledger-${safe}.pdf` };
}
