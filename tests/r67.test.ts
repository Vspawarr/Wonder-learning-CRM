// R67: the School Payment Ledger | Account Statement PDF in the owner's format (with logo).
import { writeFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { todayIST } from "@/lib/dates";
import { convertToClient } from "@/server/clients";
import { convertLead, createLead } from "@/server/leads";
import { moveOpportunity } from "@/server/opportunities";
import { cancelSalesOrder, createInvoice, createSalesOrder, recordAdvance, recordPayment, setChequeStatus } from "@/server/finance/service";
import { resolvePeriod } from "@/server/finance/ledger";
import { paymentLedger, paymentLedgerPdf } from "@/server/finance/payment-ledger";
import { leadData, makeUser, resetData } from "./helpers";

const today = todayIST();
const items = (qty: number, price: number) => ({ date: today, poNumber: `PO-${qty}`, items: [{ description: "LKG Kit", qty, price, gstRate: 0 }] });

describe("school payment ledger", () => {
  beforeEach(async () => {
    await resetData();
    await db.appSetting.upsert({
      where: { key: "features" },
      create: { key: "features", value: { paymentApproval: false } },
      update: { value: { paymentApproval: false } },
    });
  });

  it("lists payments received with PO, mode and reference, and totals PO value, received and outstanding", async () => {
    const ex = await makeUser("SALES_EXECUTIVE");
    const opp = await convertLead(ex, await createLead(ex, leadData(ex.id, { schoolName: "Ledger Format School", address: "Plot 4, MG Road" })), {
      temperature: "WARM",
    });
    await moveOpportunity(ex, opp, { stage: "WON" });
    const clientId = await convertToClient(ex, opp);

    const a = await createSalesOrder(ex, clientId, items(10, 3000)); // ₹30,000
    const b = await createSalesOrder(ex, clientId, items(4, 3250)); // ₹13,000
    const gone = await createSalesOrder(ex, clientId, items(1, 9999));
    await cancelSalesOrder(ex, gone);

    await recordAdvance(ex, a, { amount: 20000, date: today, mode: "CDC (Current Dated Cheque)", reference: "636670", bank: "SBI", chequeDate: today });
    const cheque = await db.payment.findFirstOrThrow({ where: { reference: "636670" } });
    await setChequeStatus(await makeUser("ADMIN"), cheque.id, "CLEARED");
    // A PDC still in hand is not money received yet.
    await recordAdvance(ex, a, { amount: 10000, date: today, mode: "PDC (Post Dated Cheque)", reference: "636671", bank: "SBI", chequeDate: today });
    const inv = await createInvoice(ex, b, { date: today, dueDate: today });
    await recordPayment(ex, inv, { amount: 5000, date: today, mode: "UPI", reference: "UPI123456" });

    const period = resolvePeriod({});
    const l = await paymentLedger(ex, clientId, period);
    expect(l.rows).toEqual([
      { date: expect.any(String), po: "PO-10", mode: "CDC", reference: "636670", amount: 20000 },
      { date: expect.any(String), po: "PO-4", mode: "UPI", reference: "UPI123456", amount: 5000 },
    ]);
    expect(l).toMatchObject({ poValue: 43000, received: 25000, credited: 0, outstanding: 18000 });

    const { pdf, fileName } = await paymentLedgerPdf(ex, clientId, period);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    expect(fileName).toBe("Payment-Ledger-Ledger-Format-School.pdf");
    if (process.env.R67_SAMPLE) writeFileSync(process.env.R67_SAMPLE, pdf);

    const other = await makeUser("SALES_EXECUTIVE");
    await expect(paymentLedger(other, clientId, period)).rejects.toThrow(/not found/);
  });
});
