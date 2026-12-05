// R64: what a school sees and does in its portal. Every function takes the signed-in portal user (requirePortal) and
// reads only that school's records; documents and PDFs open through the school-only file route or the same secure
// share links already sent to schools on WhatsApp (/q/, /i/, /r/).
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { fromDbDate, todayIST } from "@/lib/dates";
import type { SessionUser } from "@/lib/permissions";
import { SUPPORT_CATEGORIES } from "@/lib/portal";
import { DomainError, NotFoundError } from "../errors";
import { getFeatures } from "../features";
import { invoiceRows } from "../finance/service";
import { listMarketing } from "../marketing";
import { orderTracker } from "../tracker";
import { parse } from "../validation";
import type { PortalMe } from "./auth";

/** Reads across the CRM for one school; never shown to anyone but that school. */
const SYSTEM: SessionUser = { id: "portal", name: "School portal", email: "", role: "DIRECTOR" };

const payableOf = (r: { balance: number; pending: number; awaiting: number }) => Math.max(0, Math.round((r.balance - r.pending - r.awaiting) * 100) / 100);

export async function portalInvoices(me: PortalMe) {
  const rows = await invoiceRows(SYSTEM, { clientId: me.client.id, status: "ISSUED" });
  return rows.map((r) => ({
    id: r.id,
    number: r.number,
    date: r.date,
    dueDate: r.dueDate,
    total: r.total,
    paid: r.paid,
    balance: r.balance,
    payable: payableOf(r),
    state: r.state,
    daysOverdue: r.daysOverdue,
    link: `/i/${r.shareToken}`,
  }));
}

export async function portalHome(me: PortalMe) {
  const [invoices, track, open] = await Promise.all([
    me.client.sections.includes("accounts") ? portalInvoices(me) : Promise.resolve([]),
    me.client.sections.includes("orders") ? orderTracker(SYSTEM, { clientId: me.client.id }) : Promise.resolve({ rows: [] }),
    db.supportRequest.count({ where: { clientId: me.client.id, status: { not: "CLOSED" } } }),
  ]);
  const due = invoices.filter((i) => i.payable > 0);
  const next = [...due].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null;
  return {
    due: Math.round(due.reduce((t, i) => t + i.payable, 0) * 100) / 100,
    overdue: due.filter((i) => i.state === "OVERDUE").length,
    nextDue: next ? { number: next.number, dueDate: next.dueDate, amount: next.payable } : null,
    openOrders: track.rows.length,
    orders: track.rows.slice(0, 3),
    openRequests: open,
  };
}

export async function portalOrders(me: PortalMe, all: boolean) {
  return (await orderTracker(SYSTEM, { clientId: me.client.id, show: all ? "all" : "" })).rows;
}

export async function portalAccounts(me: PortalMe) {
  const [invoices, payments, quotations] = await Promise.all([
    portalInvoices(me),
    db.payment.findMany({
      where: { clientId: me.client.id, approval: "APPROVED", number: { not: null }, status: { not: "BOUNCED" } },
      orderBy: { date: "desc" },
      select: { id: true, number: true, amount: true, date: true, mode: true, status: true, shareToken: true, invoice: { select: { number: true } } },
    }),
    db.quotation.findMany({
      where: { status: { not: "DRAFT" }, OR: [{ clientId: me.client.id }, { opportunity: { client: { id: me.client.id } } }, { opportunity: { renewalOfId: me.client.id } }] },
      orderBy: { createdAt: "desc" },
      select: { id: true, number: true, sentAt: true, createdAt: true, shareToken: true },
    }),
  ]);
  return {
    invoices,
    payments: payments.map((p) => ({ id: p.id, number: p.number!, amount: Number(p.amount), date: fromDbDate(p.date), mode: p.mode, cleared: p.status !== "IN_HAND" && p.status !== "DEPOSITED", against: p.invoice?.number ?? null, link: `/r/${p.shareToken}` })),
    quotations: quotations.map((q) => ({ id: q.id, number: q.number, date: fromDbDate(q.sentAt ?? q.createdAt), link: `/q/${q.shareToken}` })),
  };
}

export async function portalDocuments(me: PortalMe) {
  const rows = await db.clientFile.findMany({
    where: { clientId: me.client.id },
    orderBy: { uploadedAt: "desc" },
    select: { id: true, category: true, title: true, fileName: true, size: true, uploadedAt: true },
  });
  return rows.map((r) => ({ ...r, uploadedAt: r.uploadedAt.toISOString() }));
}

/** A document of this school only (route /api/portal/files/[id]). */
export async function portalFile(me: PortalMe, id: string) {
  const f = await db.clientFile.findFirst({ where: { id, clientId: me.client.id } });
  if (!f) throw new NotFoundError("File");
  return f;
}

export async function portalMarketing() {
  if (!(await getFeatures()).marketing) return [];
  return listMarketing();
}

/* ---------- support ---------- */

const supportInput = z.object({
  category: z.enum(SUPPORT_CATEGORIES, { error: "Choose what it is about." }),
  subject: z.string().trim().min(3, "Write a short subject.").max(150),
  message: z.string().trim().min(5, "Describe the problem or question.").max(3000),
});

export async function portalRequests(me: PortalMe) {
  const rows = await db.supportRequest.findMany({ where: { clientId: me.client.id }, orderBy: { createdAt: "desc" }, take: 100, include: { portalUser: { select: { name: true } } } });
  return rows.map((r) => ({
    id: r.id,
    number: r.number,
    category: r.category,
    subject: r.subject,
    message: r.message,
    status: r.status,
    reply: r.reply,
    by: r.portalUser?.name ?? "",
    createdAt: r.createdAt.toISOString(),
    answeredAt: r.answeredAt?.toISOString() ?? null,
  }));
}

/** A request from the school: saved, on the school's timeline, and a to-do for its salesperson. */
export async function raiseSupportRequest(me: PortalMe, raw: unknown) {
  const d = parse(supportInput, raw);
  const c = await db.client.findUniqueOrThrow({ where: { id: me.client.id }, select: { ownerId: true, schoolName: true } });
  return db.$transaction(async (tx) => {
    const r = await tx.supportRequest.create({ data: { ...d, clientId: me.client.id, portalUserId: me.id } });
    await tx.task.create({
      data: {
        type: "Call",
        title: `Support request #${r.number} – ${c.schoolName}: ${d.subject}`.slice(0, 200),
        remark: `${d.category}\n${d.message}`.slice(0, 2000),
        dueDate: new Date(`${todayIST()}T00:00:00Z`),
        priority: "HIGH",
        isAuto: true,
        assigneeId: c.ownerId,
        createdById: c.ownerId,
        clientId: me.client.id,
      },
    });
    await tx.activity.create({
      data: { type: "NOTE", subject: `Support request #${r.number} from the school portal (${me.name}): ${d.subject}`, summary: `${d.category}\n${d.message}`, byId: c.ownerId, clientId: me.client.id },
    });
    return r.number;
  });
}

/* ---------- own password ---------- */

const passwordInput = z
  .object({ current: z.string().min(1, "Enter your current password."), next: z.string().min(8, "The new password needs at least 8 characters.").max(100), again: z.string() })
  .refine((d) => d.next === d.again, { message: "The two new passwords don't match.", path: ["again"] });

export async function changePortalPassword(me: PortalMe, raw: unknown) {
  const d = parse(passwordInput, raw);
  const u = await db.portalUser.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await bcrypt.compare(d.current, u.passwordHash))) throw new DomainError("The current password isn't right.");
  if (d.next === d.current) throw new DomainError("Choose a new password, different from the current one.");
  await db.portalUser.update({ where: { id: me.id }, data: { passwordHash: await bcrypt.hash(d.next, 10), mustChangePassword: false } });
}

