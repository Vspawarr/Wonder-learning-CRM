// R63: automatic WhatsApp payment reminders. Once a day (Vercel cron → /api/cron/payment-reminders) every unpaid
// invoice is checked against its schedule: 3 days before the due date, on the due date, then every 7 days while
// unpaid. A school with at least one invoice due for a reminder gets ONE message covering all its unpaid invoices,
// sent to its payments contact (or the school's mobile). Each reminder is logged per invoice and schedule date, so a
// second run the same day sends nothing twice; a failed one is tried again on the next run (up to 3 times).
// Switch: Settings → Features → "Automatic WhatsApp payment reminders"; per school: Pause on the client's
// Invoices & payments tab.
import { db } from "@/lib/db";
import { addDays, fromDbDate, todayIST, toDbDate, type DateStr } from "@/lib/dates";
import { inr } from "@/lib/format";
import { normalizeMobile } from "@/lib/phone";
import { canManageFinance, type SessionUser } from "@/lib/permissions";
import { clientScope } from "../access";
import { DomainError, NotFoundError } from "../errors";
import { getFeatures } from "../features";
import { getQuotationContent } from "../quotation/content";
import { sendTemplate, waTo, whatsappConfig, type SendResult, type WhatsAppConfig } from "../whatsapp";
import { invoiceRows, type InvoiceRow } from "./service";

export const BEFORE_DAYS = 3;
export const EVERY_DAYS = 7;
export const MAX_ATTEMPTS = 3;

const dmy = (s: DateStr) => s.split("-").reverse().join("/");
const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * The schedule date of the reminder this invoice should have had by `today` (the latest of: 3 days before the due
 * date, the due date, due date + 7, + 14…), or null when none is due yet. Dates before the invoice itself are skipped
 * (an invoice raised 1 day before its due date gets its first reminder on the due date).
 */
export function reminderDate(inv: { date: DateStr; dueDate: DateStr }, today: DateStr): DateStr | null {
  if (today < inv.dueDate) {
    const before = addDays(inv.dueDate, -BEFORE_DAYS);
    return before <= today && before >= inv.date ? before : null;
  }
  // On or after the due date: the due date, or the last 7-day step since.
  const days = Math.round((toDbDate(today).getTime() - toDbDate(inv.dueDate).getTime()) / 864e5);
  return addDays(inv.dueDate, Math.floor(days / EVERY_DAYS) * EVERY_DAYS);
}

/** Still to be paid: not counting cheques waiting to clear or payments waiting for Accounts' approval. */
export const payableOf = (r: Pick<InvoiceRow, "balance" | "pending" | "awaiting">) => r2(Math.max(0, r.balance - r.pending - r.awaiting));

/** The company's phone from the quotation footer ("Contact: 8956022183 | …"), for the "contact" line. */
async function companyPhone() {
  const c = await getQuotationContent();
  return /contact:\s*([+\d][\d\s-]{7,})/i.exec(c.footerLines.join(" "))?.[1]?.trim() ?? "";
}

/** The message to get approved in Meta's WhatsApp Manager (template "payment_reminder", category Utility, English). */
export const TEMPLATE_TEXT = `Dear {{1}},

This is a gentle reminder from Wonder Learning India that {{2}} is pending against {{3}}. {{4}}

Kindly arrange the payment at the earliest. You can view the invoice here: {{5}}

Please ignore this message if the payment is already made. For any query, please contact {{6}}.

Thank you,
Wonder Learning India Pvt. Ltd.`;

/** Sample values Meta asks for when the template is submitted. */
export const TEMPLATE_SAMPLES = ["Sunshine Kids Preschool", "₹45,000", "invoice INV/2026/12/004", "It was due on 01/12/2026 (4 days ago).", "https://wonder-learning-crm.vercel.app/i/abc123", "Viren Dogra (9876543210)"];

/** The template's values {{1}}…{{6}} for one school, from all its unpaid invoices. docs/WHATSAPP_SETUP.md has the text. */
export function reminderValues(
  rows: InvoiceRow[],
  o: { today: DateStr; baseUrl: string; owner: { name: string; mobile: string | null }; companyPhone: string },
): string[] {
  const due = rows.filter((r) => payableOf(r) > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const first = due[0];
  const total = r2(due.reduce((t, r) => t + payableOf(r), 0));
  const c = first.client;
  const who = c.payContact?.name?.trim() || c.schoolName;
  const invoices = due.length === 1 ? `invoice ${first.number}` : `${due.length} invoices (${due.map((r) => r.number).join(", ")})`;
  const late = Math.round((toDbDate(o.today).getTime() - toDbDate(first.dueDate).getTime()) / 864e5);
  const when =
    late > 0
      ? `${due.length === 1 ? "It was" : "The oldest was"} due on ${dmy(first.dueDate)} (${late} day${late === 1 ? "" : "s"} ago).`
      : late === 0
        ? `${due.length === 1 ? "It is" : "The first is"} due today (${dmy(first.dueDate)}).`
        : `${due.length === 1 ? "It is" : "The first is"} due on ${dmy(first.dueDate)}.`;
  const ownerMobile = normalizeMobile(o.owner.mobile);
  const contact = ownerMobile.length === 10 ? `${o.owner.name} (${ownerMobile})` : o.companyPhone ? `${o.owner.name} or ${o.companyPhone}` : o.owner.name;
  return [who, inr(total), invoices, when, `${o.baseUrl}/i/${first.shareToken}`, contact];
}

/** Everyone sees all invoices: the reminder run isn't any one person's. */
const SYSTEM: SessionUser = { id: "system", name: "Automatic reminders", email: "", role: "DIRECTOR" };

export type RunSummary = { ran: boolean; reason?: string; sent: number; failed: number; schools: { school: string; to: string | null; ok: boolean; error?: string; invoices: string[] }[] };

export async function runPaymentReminders(o: {
  baseUrl: string;
  today?: DateStr;
  config?: WhatsAppConfig | null;
  send?: (cfg: WhatsAppConfig, to: string, values: string[]) => Promise<SendResult>;
}): Promise<RunSummary> {
  const today = o.today ?? todayIST();
  const summary: RunSummary = { ran: false, sent: 0, failed: 0, schools: [] };
  if (!(await getFeatures()).autoReminders) return { ...summary, reason: "Switched off in Settings → Features." };
  const cfg = o.config === undefined ? whatsappConfig() : o.config;
  if (!cfg) return { ...summary, reason: "WhatsApp Business API is not connected (WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID)." };
  const send = o.send ?? sendTemplate;
  summary.ran = true;

  const rows = (await invoiceRows(SYSTEM, { status: "ISSUED", client: { autoReminders: true } })).filter((r) => payableOf(r) > 0);
  if (!rows.length) return summary;
  const logs = await db.paymentReminder.findMany({ where: { invoiceId: { in: rows.map((r) => r.id) } } });
  const logOf = new Map(logs.map((l) => [`${l.invoiceId}|${fromDbDate(l.scheduledFor)}`, l]));

  // Invoices due for a reminder today, by school.
  const due = new Map<string, { row: InvoiceRow; on: DateStr }[]>();
  for (const row of rows) {
    const on = reminderDate(row, today);
    if (!on) continue;
    const log = logOf.get(`${row.id}|${on}`);
    if (log && (log.status === "SENT" || log.attempts >= MAX_ATTEMPTS)) continue;
    due.set(row.client.id, [...(due.get(row.client.id) ?? []), { row, on }]);
  }
  if (!due.size) return summary;

  const phone = await companyPhone();
  const owners = new Map(
    (await db.user.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.client.owner.id))] } }, select: { id: true, name: true, mobile: true } })).map((u) => [u.id, u]),
  );
  for (const [clientId, items] of due) {
    const all = rows.filter((r) => r.client.id === clientId);
    const c = all[0].client;
    const to = waTo(c.payContact?.mobile) ?? waTo(c.mobile);
    const owner = owners.get(c.owner.id) ?? { name: c.owner.name, mobile: null };
    const result: SendResult = to
      ? await send(cfg, to, reminderValues(all, { today, baseUrl: o.baseUrl, owner, companyPhone: phone }))
      : { ok: false, error: "No valid 10-digit mobile for the school or its payments contact." };
    const total = r2(all.reduce((t, r) => t + payableOf(r), 0));
    await db.$transaction(async (tx) => {
      for (const { row, on } of items) {
        const data = { status: result.ok ? ("SENT" as const) : ("FAILED" as const), to: to ?? "", messageId: result.ok ? result.id : null, error: result.ok ? null : result.error };
        await tx.paymentReminder.upsert({
          where: { invoiceId_scheduledFor: { invoiceId: row.id, scheduledFor: toDbDate(on) } },
          create: { ...data, invoiceId: row.id, clientId, scheduledFor: toDbDate(on) },
          update: { ...data, attempts: { increment: 1 } },
        });
      }
      await tx.activity.create({
        data: {
          type: "WHATSAPP",
          subject: result.ok
            ? `Automatic WhatsApp payment reminder sent to ${to}: ${inr(total)} due (${all.map((r) => r.number).join(", ")})`
            : `Automatic WhatsApp payment reminder NOT sent: ${result.error}`,
          byId: c.owner.id,
          clientId,
        },
      });
    });
    if (result.ok) summary.sent++;
    else summary.failed++;
    summary.schools.push({ school: c.schoolName, to, ok: result.ok, error: result.ok ? undefined : result.error, invoices: all.map((r) => r.number) });
  }
  return summary;
}

/* ---------- screens ---------- */

export async function setClientAutoReminders(user: SessionUser, clientId: string, on: boolean) {
  if (!canManageFinance(user.role)) throw new DomainError("Only Admin, Director or Sales Head can change automatic reminders.");
  const c = await db.client.findFirst({ where: { id: clientId, ...clientScope(user) }, select: { id: true } });
  if (!c) throw new NotFoundError("Client");
  await db.$transaction([
    db.client.update({ where: { id: clientId }, data: { autoReminders: on } }),
    db.activity.create({ data: { type: "SYSTEM", subject: `Automatic WhatsApp payment reminders ${on ? "switched on" : "paused"}`, byId: user.id, clientId } }),
  ]);
}

/** The latest reminders, for Settings → WhatsApp reminders (and its export). */
export async function reminderLog(user: SessionUser, take = 200) {
  if (!canManageFinance(user.role)) throw new DomainError("Only Admin, Director or Sales Head can see the reminder log.");
  const rows = await db.paymentReminder.findMany({
    orderBy: { updatedAt: "desc" },
    take,
    include: { invoice: { select: { number: true } }, client: { select: { id: true, schoolName: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    at: r.updatedAt,
    scheduledFor: fromDbDate(r.scheduledFor),
    school: r.client.schoolName,
    clientId: r.client.id,
    invoice: r.invoice.number,
    to: r.to,
    status: r.status,
    error: r.error,
    attempts: r.attempts,
  }));
}

/** A test message to one number (Settings → WhatsApp reminders), with sample values. */
export async function sendTestReminder(user: SessionUser, mobile: string, baseUrl: string) {
  if (!canManageFinance(user.role)) throw new DomainError("Only Admin, Director or Sales Head can send a test.");
  const cfg = whatsappConfig();
  if (!cfg) throw new DomainError("WhatsApp Business API isn't connected yet (see the steps on this page).");
  const to = waTo(mobile);
  if (!to) throw new DomainError("Enter a 10-digit mobile number.");
  const today = todayIST();
  const values = ["Test School", inr(12500), "invoice TEST/001", `It is due on ${dmy(addDays(today, BEFORE_DAYS))}.`, `${baseUrl}/login`, `${user.name}`];
  const r = await sendTemplate(cfg, to, values);
  if (!r.ok) throw new DomainError(`WhatsApp refused the message: ${r.error}`);
  return r.id;
}
