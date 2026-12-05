// R63: automatic WhatsApp payment reminders.
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { addDays, todayIST } from "@/lib/dates";
import { DEFAULT_FEATURES } from "@/lib/features";
import { convertToClient } from "@/server/clients";
import { saveContact } from "@/server/contacts";
import { setFeature } from "@/server/features";
import { createInvoice, createSalesOrder, recordPayment } from "@/server/finance/service";
import { reminderDate, reminderValues, runPaymentReminders, setClientAutoReminders, TEMPLATE_SAMPLES, TEMPLATE_TEXT } from "@/server/finance/reminders";
import { convertLead, createLead } from "@/server/leads";
import { moveOpportunity } from "@/server/opportunities";
import { templateText, waTo, whatsappConfig, type WhatsAppConfig } from "@/server/whatsapp";
import { leadData, makeUser, resetData } from "./helpers";

const today = todayIST();
const cfg: WhatsAppConfig = { token: "t", phoneNumberId: "123", template: "payment_reminder", lang: "en" };

describe("schedule", () => {
  const inv = { date: "2026-12-01", dueDate: "2026-12-20" };
  it("3 days before, on the due date, then every 7 days", () => {
    expect(reminderDate(inv, "2026-12-16")).toBeNull();
    expect(reminderDate(inv, "2026-12-17")).toBe("2026-12-17");
    expect(reminderDate(inv, "2026-12-19")).toBe("2026-12-17");
    expect(reminderDate(inv, "2026-12-20")).toBe("2026-12-20");
    expect(reminderDate(inv, "2026-12-26")).toBe("2026-12-20");
    expect(reminderDate(inv, "2026-12-27")).toBe("2026-12-27");
    expect(reminderDate(inv, "2027-01-03")).toBe("2027-01-03");
    expect(reminderDate(inv, "2027-01-05")).toBe("2027-01-03");
  });
  it("skips the before-due reminder when the invoice is newer than that", () => {
    expect(reminderDate({ date: "2026-12-19", dueDate: "2026-12-20" }, "2026-12-19")).toBeNull();
    expect(reminderDate({ date: "2026-12-19", dueDate: "2026-12-20" }, "2026-12-20")).toBe("2026-12-20");
  });
});

describe("WhatsApp pieces", () => {
  it("numbers, values and settings", () => {
    expect(waTo("98220 12345")).toBe("919822012345");
    expect(waTo("+91 98220-12345")).toBe("919822012345");
    expect(waTo("12345")).toBeNull();
    expect(templateText("a\n b\t  c     d")).toBe("a b c d");
    expect(templateText("  ")).toBe("-");
    expect(whatsappConfig({})).toBeNull();
    expect(whatsappConfig({ WHATSAPP_TOKEN: "x", WHATSAPP_PHONE_NUMBER_ID: "1" })).toEqual({ token: "x", phoneNumberId: "1", template: "payment_reminder", lang: "en" });
    expect(TEMPLATE_TEXT.match(/\{\{\d\}\}/g)).toHaveLength(TEMPLATE_SAMPLES.length);
  });
  it("the automatic reminders start switched off", () => {
    expect(DEFAULT_FEATURES.autoReminders).toBe(false);
    expect(DEFAULT_FEATURES.marketing).toBe(true);
  });
});

describe("daily run", () => {
  let ex: Awaited<ReturnType<typeof makeUser>>, admin: Awaited<ReturnType<typeof makeUser>>, clientId: string;
  const sent: { to: string; values: string[] }[] = [];
  let fail = false;
  const send = async (_c: WhatsAppConfig, to: string, values: string[]) => {
    sent.push({ to, values });
    return fail ? ({ ok: false, error: "Template not approved (code 132001)" } as const) : ({ ok: true, id: `wamid.${sent.length}` } as const);
  };
  const run = (day = today) => runPaymentReminders({ baseUrl: "https://crm.test", today: day, config: cfg, send });

  beforeEach(async () => {
    await resetData();
    sent.length = 0;
    fail = false;
    await db.appSetting.upsert({ where: { key: "features" }, create: { key: "features", value: { paymentApproval: false } }, update: { value: { paymentApproval: false } } });
    ex = await makeUser("SALES_EXECUTIVE", "Asha Exec");
    admin = await makeUser("ADMIN");
    const opp = await convertLead(ex, await createLead(ex, leadData(ex.id, { schoolName: "Sunshine Kids", mobile: "9822012345" })), { temperature: "WARM" });
    await moveOpportunity(ex, opp, { stage: "WON" });
    clientId = await convertToClient(ex, opp);
  });

  async function invoice(due: string, amount = 30000) {
    const so = await createSalesOrder(ex, clientId, { date: today, items: [{ description: "LKG Kit", qty: 1, price: amount, gstRate: 0 }] });
    return createInvoice(ex, so, { date: addDays(today, -40), dueDate: due });
  }

  it("does nothing while switched off or not connected", async () => {
    await invoice(today);
    expect(await run()).toMatchObject({ ran: false, reason: expect.stringMatching(/Switched off/) });
    await setFeature(admin, "autoReminders", true);
    expect(await runPaymentReminders({ baseUrl: "x", today, config: null, send })).toMatchObject({ ran: false, reason: expect.stringMatching(/not connected/) });
    expect(sent).toEqual([]);
  });

  it("sends one message per school for all its unpaid invoices, never twice for the same reminder", async () => {
    await setFeature(admin, "autoReminders", true);
    await invoice(today, 30000); // due today → reminder
    await invoice(addDays(today, 10), 20000); // not yet → but included in the total
    const r = await run();
    expect(r).toMatchObject({ ran: true, sent: 1, failed: 0 });
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("919822012345");
    const [who, amount, invoices, when, link] = sent[0].values;
    expect(who).toBe("Sunshine Kids");
    expect(amount).toBe("₹50,000");
    expect(invoices).toMatch(/^2 invoices \(/);
    expect(when).toMatch(/The first is due today/);
    expect(link).toMatch(/^https:\/\/crm\.test\/i\//);
    expect((await db.activity.findFirstOrThrow({ where: { clientId, subject: { startsWith: "Automatic WhatsApp" } } })).subject).toMatch(/sent to 919822012345: ₹50,000 due/);

    // Same day again: nothing new.
    expect(await run()).toMatchObject({ sent: 0 });
    // A week later the overdue one is reminded again.
    expect(await run(addDays(today, 7))).toMatchObject({ sent: 1 });
    expect(sent[1].values[3]).toMatch(/was due on .* \(7 days ago\)/);
  });

  it("goes to the payments contact, retries a failed send, and stops when paid or paused", async () => {
    await setFeature(admin, "autoReminders", true);
    await saveContact(ex, clientId, null, { name: "Ravi Accounts", role: "Accounts", mobile: "9876500000", forPayments: true });
    const inv = await invoice(today);
    fail = true;
    expect(await run()).toMatchObject({ sent: 0, failed: 1 });
    expect(await db.paymentReminder.findFirstOrThrow()).toMatchObject({ status: "FAILED", attempts: 1, to: "919876500000", error: expect.stringMatching(/not approved/) });
    fail = false;
    expect(await run()).toMatchObject({ sent: 1 });
    expect(sent[1].values[0]).toBe("Ravi Accounts");
    expect(await db.paymentReminder.findFirstOrThrow()).toMatchObject({ status: "SENT", attempts: 2 });

    // Paused school: nothing.
    await setClientAutoReminders(admin, clientId, false);
    expect(await run(addDays(today, 7))).toMatchObject({ sent: 0 });
    await setClientAutoReminders(admin, clientId, true);
    // Paid in full: nothing.
    await recordPayment(ex, inv, { amount: 30000, date: today, mode: "UPI" });
    expect(await run(addDays(today, 7))).toMatchObject({ sent: 0 });
    await expect(setClientAutoReminders(ex, clientId, false)).rejects.toThrow(/Only Admin/);
  });

  it("a school without a valid mobile is logged as not sent", async () => {
    await setFeature(admin, "autoReminders", true);
    await db.client.update({ where: { id: clientId }, data: { mobile: "123" } });
    await invoice(today);
    expect(await run()).toMatchObject({ sent: 0, failed: 1 });
    expect(sent).toEqual([]);
    expect((await db.paymentReminder.findFirstOrThrow()).error).toMatch(/No valid 10-digit mobile/);
  });
});

describe("message values", () => {
  it("one invoice, overdue, salesperson's mobile", () => {
    const row = { number: "INV/1", dueDate: "2026-12-01", balance: 1000, pending: 0, awaiting: 0, shareToken: "tok", client: { schoolName: "A School", payContact: null } };
    const v = reminderValues([row as never], { today: "2026-12-05", baseUrl: "https://x", owner: { name: "Viren", mobile: "98220 12345" }, companyPhone: "8956022183" });
    expect(v).toEqual(["A School", "₹1,000", "invoice INV/1", "It was due on 01/12/2026 (4 days ago).", "https://x/i/tok", "Viren (9822012345)"]);
    const w = reminderValues([row as never], { today: "2026-11-28", baseUrl: "https://x", owner: { name: "Viren", mobile: null }, companyPhone: "8956022183" });
    expect(w[3]).toBe("It is due on 01/12/2026.");
    expect(w[5]).toBe("Viren or 8956022183");
  });
});
