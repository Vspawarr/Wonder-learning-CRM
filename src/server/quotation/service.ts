import { randomBytes } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { CLOSED_STAGES } from "@/lib/constants";
import { addDays, fromDbDate, isDateStr, todayIST, toDbDate } from "@/lib/dates";
import { getFeatures } from "../features";
import type { SessionUser } from "@/lib/permissions";
import { clientScope, leadScope, oppScope } from "../access";
import { DomainError, NotFoundError } from "../errors";
import { isEmailConfigured, sendMail } from "../mailer";
import { moveOpportunity } from "../opportunities";
import { parse } from "../validation";
import { linePricing, optionalItems, type KitCustom, type PricedProduct } from "@/lib/kit-custom";
import type { KitSection } from "@/lib/quotation-text";
import { isSupportService } from "@/lib/kits";
import { quotationKitLines } from "@/server/products/checklist";
import { getQuotationContent } from "./content";
import { renderQuotationPdf, type QuotationPdfData } from "./pdf";

const money = z
  .union([z.number(), z.string()])
  // A blank box is "missing", not zero.
  .transform((v) => (typeof v === "string" ? (v.trim() === "" ? NaN : Number(v.replace(/,/g, "").trim())) : v))
  .refine((n) => Number.isFinite(n) && n >= 0 && n < 1e9, "Enter a valid amount.");

const kitCustomInput = z
  .object({
    removed: z.array(z.string().trim().min(1).max(200)).max(100),
    added: z
      .array(
        z.object({
          productId: z.string().nullish().transform((x) => x || null),
          name: z.string().trim().min(1).max(200),
          sp: z.coerce.number().min(0).max(1e6),
          mrp: z.coerce.number().min(0).max(1e6),
          rb: z.coerce.number().min(0).max(1e6).nullish(),
          fromKit: z.boolean().optional(),
        }),
      )
      .max(50),
  })
  .nullish()
  .transform((c) => (c && (c.removed.length || c.added.length) ? c : null));

const r2 = (n: number) => Math.round(n * 100) / 100;

const asSections = (v: Prisma.JsonValue | null): KitSection[] | null => (Array.isArray(v) && v.length ? (v as unknown as KitSection[]) : null);
const pricedProduct = (p: {
  price: Prisma.Decimal | null;
  mrp: Prisma.Decimal | null;
  floorPrice: Prisma.Decimal | null;
  contents: Prisma.JsonValue;
}): PricedProduct => ({
  price: p.price == null ? null : Number(p.price),
  mrp: p.mrp == null ? null : Number(p.mrp),
  floor: p.floorPrice == null ? null : Number(p.floorPrice),
  contents: asSections(p.contents),
});
const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/**
 * R68: product lines follow Settings → Products. Compulsory kit items always stay in; add-ons take their
 * prices from the catalogue; the MRP is fixed; the selling price may be changed but not below the
 * rock-bottom price. Support services are stored separately with their MRP (selling price nil).
 */
async function applyPriceRules(d: z.infer<typeof quotationInput>) {
  const ids = new Set<string>([...d.services]);
  for (const it of d.items) {
    if (it.productId) ids.add(it.productId);
    for (const a of it.kit?.added ?? []) if (a.productId) ids.add(a.productId);
  }
  const products = new Map((await db.product.findMany({ where: { id: { in: [...ids] } } })).map((p) => [p.id, p]));
  const items = d.items.map((it) => {
    const p = it.productId ? products.get(it.productId) : undefined;
    if (!p) return it;
    if (isSupportService(p)) throw new DomainError(`${p.name} is a support service: tick it under Support services instead.`);
    const pp = pricedProduct(p);
    const sections = pp.contents ?? [];
    const optional = new Map(optionalItems(sections).map((a) => [a.name, a]));
    const added = (it.kit?.added ?? []).flatMap((a) => {
      if (a.fromKit) {
        const o = optional.get(a.name);
        if (!o) throw new DomainError(`${a.name} is not an optional item of ${p.name}.`);
        return [o];
      }
      const x = a.productId ? products.get(a.productId) : undefined;
      if (!x) return [];
      if (asSections(x.contents) || isSupportService(x)) throw new DomainError(`${x.name} can't be added inside a kit.`);
      const xp = pricedProduct(x);
      return [{ productId: x.id, name: x.name, sp: xp.price ?? 0, mrp: xp.mrp ?? 0, rb: xp.floor }];
    });
    // Compulsory items can no longer be taken out (older quotations may have some taken out).
    const kit: KitCustom | null = added.length ? { removed: [], added } : null;
    const priced = linePricing(pp, kit);
    if (priced.floor != null && it.price < priced.floor - 0.005)
      throw new DomainError(`${it.description}: the selling price ${inr(it.price)} is below the rock-bottom price ${inr(priced.floor)}.`);
    return { ...it, kit, mrp: priced.mrp ?? it.mrp };
  });
  // R71: what the school sees per kit (price + hidden transport) may never be more than the printed MRP.
  for (const it of items) {
    if (it.mrp > 0 && it.price + it.transport > it.mrp + 0.005)
      throw new DomainError(
        `${it.description}: the price ${inr(r2(it.price + it.transport))}${it.transport ? " (with transport)" : ""} is more than the MRP ${inr(it.mrp)}. Check the MRP of the kit and its add-ons in Settings → Products.`,
      );
    // The kit's own share, printed under the line next to its add-ons, can't be above the kit's MRP either.
    const added = it.kit?.added ?? [];
    const kitMrp = r2(it.mrp - added.reduce((t, a) => t + a.mrp, 0));
    const kitPrice = r2(it.price + it.transport - added.reduce((t, a) => t + a.sp, 0));
    if (added.length && kitMrp > 0 && kitPrice > kitMrp + 0.005)
      throw new DomainError(
        `${it.description}: with the add-ons at their prices, the kit itself comes to ${inr(kitPrice)}, more than its MRP ${inr(kitMrp)}. Lower the price to ${inr(r2(kitMrp + added.reduce((t, a) => t + a.sp, 0) - it.transport))} or less.`,
      );
  }
  const services = d.services.flatMap((id) => {
    const p = products.get(id);
    return p && isSupportService(p) ? [{ productId: p.id, name: p.name, mrp: p.mrp == null ? 0 : Number(p.mrp) }] : [];
  });
  return { ...d, items, services };
}

export type QuotedService = { productId: string; name: string; mrp: number };
/** R68: the support services stored on a quotation. */
export const quotedServices = (v: Prisma.JsonValue | null): QuotedService[] =>
  Array.isArray(v) ? (v as unknown as QuotedService[]).filter((x) => x && typeof x.name === "string") : [];

/** Rows to store: the price the school sees includes the hidden transport. */
const itemRows = (items: z.infer<typeof quotationInput>["items"]) =>
  items.map((it, i) => ({
    productId: it.productId,
    description: it.description,
    mrp: it.mrp,
    price: r2(it.price + it.transport),
    transport: it.transport,
    qty: it.qty,
    kit: it.kit ?? Prisma.DbNull,
    sortOrder: i,
  }));
/** A stored row back in the editor's terms (price before transport). */
const editRow = (i: { productId: string | null; description: string; mrp: Prisma.Decimal; price: Prisma.Decimal; transport: Prisma.Decimal; kit: Prisma.JsonValue; qty: number | null }) => ({
  productId: i.productId,
  qty: i.qty,
  description: i.description,
  mrp: Number(i.mrp),
  price: r2(Number(i.price) - Number(i.transport)),
  transport: Number(i.transport),
  kit: (i.kit as KitCustom | null) ?? null,
});

export const quotationInput = z.object({
  date: z.string().refine(isDateStr, "Enter the quotation date."),
  validityDays: z.coerce.number().int().min(1, "Validity must be at least 1 day.").max(365),
  toLine: z.string().trim().min(1, "Enter who the quotation is addressed to (e.g. The Director).").max(120),
  schoolName: z.string().trim().min(1, "Enter the school name.").max(200),
  address: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((s) => s || null),
  items: z
    .array(
      z.object({
        productId: z
          .string()
          .nullish()
          .transform((s) => s || null),
        description: z.string().trim().min(1, "Each line needs a description.").max(200),
        mrp: money,
        /** Per kit before transport; the transport is added on save. */
        price: money,
        transport: z
          .union([z.number(), z.string()])
          .nullish()
          .transform((v) => (v == null || (typeof v === "string" && v.trim() === "") ? 0 : Number(String(v).replace(/,/g, "").trim())))
          .refine((n) => Number.isFinite(n) && n >= 0 && n < 1e6, "Enter a valid transport amount."),
        kit: kitCustomInput,
        /** R73: number of kits (students). Blank = not given. */
        qty: z
          .union([z.number(), z.string()])
          .nullish()
          .transform((v) => (v == null || (typeof v === "string" && v.trim() === "") ? null : Number(String(v).replace(/,/g, "").trim())))
          .refine((n) => n === null || (Number.isInteger(n) && n >= 1 && n <= 100000), "Enter the number of kits as a whole number."),
      }),
    )
    .min(1, "Add at least one product.")
    .max(50)
    // R73: kits for every line or for none, so the total (kits × price) adds up.
    .refine((items) => items.every((i) => i.qty !== null) || items.every((i) => i.qty === null), "Enter the number of kits on every line (or leave it blank on all)."),
  /** R68: ids of the support services ticked for this school. */
  services: z.array(z.string().min(1).max(40)).max(50).default([]),
});

export const emailInput = z.object({
  to: z.string().trim().pipe(z.email("Enter the school's email address.")),
  cc: z
    .string()
    .trim()
    .nullish()
    .transform((s) => s || null)
    .refine((s) => s === null || s.split(",").every((x) => z.email().safeParse(x.trim()).success), "Check the CC email address."),
  message: z.string().trim().min(1, "Write a short message.").max(4000),
});

const formatNumber = (y: number, m: number, seq: number) => `QUO/${y}/${String(m).padStart(2, "0")}/${String(seq).padStart(3, "0")}`;

/** New business is quoted on an opportunity (or already on the lead); repeat orders on an existing client. */
export type QuoteParent = { opportunityId: string } | { clientId: string } | { leadId: string };
const asParent = (p: string | QuoteParent): QuoteParent => (typeof p === "string" ? { opportunityId: p } : p);

async function loadParent(user: SessionUser, parent: QuoteParent): Promise<{
  opportunityId: string | null;
  clientId: string | null;
  /** The lead the quotation itself belongs to (lead-stage quotations only). */
  quoteLeadId: string | null;
  leadId: string | null;
  closed: boolean;
  schoolName: string;
  address: string;
}> {
  if ("leadId" in parent) {
    const l = await db.lead.findFirst({ where: { id: parent.leadId, ...leadScope(user) } });
    if (!l) throw new NotFoundError("Lead");
    // Once converted, quotations live on its opportunity.
    if (l.status === "CONVERTED") {
      const opp = await db.opportunity.findFirst({ where: { leadId: l.id }, select: { id: true } });
      if (opp) return loadParent(user, { opportunityId: opp.id });
    }
    if (l.status === "DISQUALIFIED") throw new DomainError("This lead is disqualified, so it can't get a quotation.");
    return {
      opportunityId: null,
      clientId: null,
      quoteLeadId: l.id,
      leadId: l.id,
      closed: false,
      schoolName: l.schoolName,
      address: [l.address, l.area, l.city].filter(Boolean).join(", "),
    };
  }
  if ("clientId" in parent) {
    const c = await db.client.findFirst({
      where: { id: parent.clientId, ...clientScope(user) },
    });
    if (!c) throw new NotFoundError("Client");
    return {
      opportunityId: null,
      clientId: c.id,
      quoteLeadId: null,
      leadId: null,
      closed: false,
      schoolName: c.schoolName,
      address: [c.address, c.area, c.city].filter(Boolean).join(", "),
    };
  }
  const opp = await db.opportunity.findFirst({
    where: { id: parent.opportunityId, ...oppScope(user) },
    include: { lead: true },
  });
  if (!opp) throw new NotFoundError("Opportunity");
  const l = opp.lead;
  return {
    opportunityId: opp.id,
    clientId: null,
    quoteLeadId: null,
    leadId: opp.leadId,
    closed: CLOSED_STAGES.includes(opp.stage),
    schoolName: opp.schoolName,
    address: l ? [l.address, l.area, l.city].filter(Boolean).join(", ") : "",
  };
}

/** Visible when its opportunity or its client is visible to this user. */
export const quotationScope = (user: SessionUser): Prisma.QuotationWhereInput => ({
  OR: [{ opportunity: { is: oppScope(user) } }, { client: { is: clientScope(user) } }, { opportunityId: null, clientId: null, lead: { is: leadScope(user) } }],
});

export async function loadQuotation(user: SessionUser, id: string) {
  const q = await db.quotation.findFirst({
    where: { id, ...quotationScope(user) },
    include: {
      opportunity: true,
      lead: { select: { id: true, status: true, assignedToId: true } },
      items: { orderBy: { sortOrder: "asc" }, include: { product: { select: { name: true } } } },
      preparedBy: true,
    },
  });
  if (!q) throw new NotFoundError("Quotation");
  return q;
}

/** Suggested values for a new quotation on this opportunity or client. */
export async function quotationDefaults(user: SessionUser, parentRef: string | QuoteParent) {
  const parent = await loadParent(user, asParent(parentRef));
  const content = await getQuotationContent();
  const items = parent.opportunityId
    ? await db.opportunityItem.findMany({
        where: { opportunityId: parent.opportunityId },
        include: { product: true },
      })
    : [];
  return {
    date: todayIST(),
    validityDays: content.defaultValidityDays,
    toLine: "The Director",
    schoolName: parent.schoolName,
    address: parent.address,
    // Support services chosen on the deal are ticked; everything else becomes a line.
    services: items.filter((i) => isSupportService(i.product)).map((i) => i.productId),
    items: items
      .filter((i) => !isSupportService(i.product))
      .map((i) => ({
        productId: i.productId,
        description: i.product.name,
        mrp: i.product.mrp == null ? "" : String(Number(i.product.mrp)),
        price: i.product.price == null ? "" : String(Number(i.product.price)),
        transport: "",
        kit: null as KitCustom | null,
        // The deal's quantity, when more than one was entered there.
        qty: i.qty > 1 ? String(i.qty) : "",
      })),
  };
}

/** A draft's saved values, in the editor's shape. */
export async function quotationForEdit(user: SessionUser, id: string) {
  const q = await loadQuotation(user, id);
  return {
    date: fromDbDate(q.date),
    validityDays: String(q.validityDays),
    toLine: q.toLine,
    schoolName: q.schoolName,
    address: q.address ?? "",
    items: q.items.map((i) => {
      const r = editRow(i);
      return { ...r, mrp: String(r.mrp), price: String(r.price), transport: r.transport ? String(r.transport) : "", qty: r.qty ? String(r.qty) : "" };
    }),
    services: quotedServices(q.services).map((x) => x.productId),
  };
}

export async function createQuotation(user: SessionUser, parentRef: string | QuoteParent, raw: unknown) {
  const d = await applyPriceRules(parse(quotationInput, raw));
  const parent = await loadParent(user, asParent(parentRef));
  if (parent.closed) throw new DomainError("Quotations can't be created for a closed deal.");
  const { opportunityId, clientId } = parent;
  const [y, m] = todayIST().split("-").map(Number);
  // Running number per month; retry if two people create one at the same moment.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.$transaction(async (tx) => {
        const last = await tx.quotation.aggregate({
          where: { year: y, month: m },
          _max: { seq: true },
        });
        const seq = (last._max.seq ?? 0) + 1;
        const q = await tx.quotation.create({
          data: {
            number: formatNumber(y, m, seq),
            year: y,
            month: m,
            seq,
            opportunityId,
            clientId,
            leadId: parent.quoteLeadId,
            date: toDbDate(d.date),
            validityDays: d.validityDays,
            toLine: d.toLine,
            schoolName: d.schoolName,
            address: d.address,
            shareToken: randomBytes(24).toString("base64url"),
            preparedById: user.id,
            services: d.services.length ? d.services : Prisma.DbNull,
            items: { create: itemRows(d.items) },
          },
        });
        await tx.activity.create({
          data: {
            type: "SYSTEM",
            subject: `Quotation ${q.number} drafted`,
            byId: user.id,
            opportunityId,
            clientId,
            leadId: parent.leadId,
          },
        });
        return q.id;
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") continue;
      throw e;
    }
  }
  throw new DomainError("Couldn't number the quotation. Please try again.");
}

export async function updateQuotation(user: SessionUser, id: string, raw: unknown) {
  const d = await applyPriceRules(parse(quotationInput, raw));
  const q = await loadQuotation(user, id);
  // R46: a sent quotation can be corrected too (same number), until a sales order is made from it.
  if (await db.salesOrder.count({ where: { quotationId: id } }))
    throw new DomainError("A sales order was made from this quotation, so it can't be changed. Use Revise to make a new version.");
  const rows = itemRows(d.items);
  // The PO template's kit quantities and checklist ticks (R48) follow their lines by name.
  const po = q.poDetails as { kits?: (number | null)[]; pages?: ({ on: boolean; off: string[] } | null)[] } | null;
  const lineOf = new Map(q.items.map((it, i) => [it.description, i]));
  const moved = <T,>(list: T[] | undefined) => rows.map((r) => (lineOf.has(r.description) ? (list?.[lineOf.get(r.description)!] ?? null) : null));
  const poDetails = po?.kits ? { ...po, kits: moved(po.kits), ...(po.pages ? { pages: moved(po.pages) } : {}) } : undefined;
  await db.$transaction([
    db.quotationItem.deleteMany({ where: { quotationId: id } }),
    db.quotation.update({
      where: { id },
      data: {
        date: toDbDate(d.date),
        validityDays: d.validityDays,
        toLine: d.toLine,
        schoolName: d.schoolName,
        address: d.address,
        services: d.services.length ? d.services : Prisma.DbNull,
        items: { create: rows },
        ...(poDetails ? { poDetails } : {}),
      },
    }),
    ...(q.status === "SENT"
      ? [
          db.activity.create({
            data: {
              type: "SYSTEM",
              subject: `Quotation ${q.number} edited after it was sent: send it again so the school has the latest`,
              byId: user.id,
              opportunityId: q.opportunityId,
              clientId: q.clientId,
              leadId: q.opportunityId || q.clientId ? null : q.leadId,
            },
          }),
        ]
      : []),
  ]);
}

export async function deleteQuotation(user: SessionUser, id: string) {
  const q = await loadQuotation(user, id);
  if (q.status !== "DRAFT") throw new DomainError("Only a draft can be deleted.");
  await db.quotation.delete({ where: { id } });
}

/** A new draft copied from an existing quotation (e.g. after a price change). */
export async function reviseQuotation(user: SessionUser, id: string) {
  const q = await loadQuotation(user, id);
  // A quotation from a deal that has since become a client is revised on the client.
  const client =
    q.clientId || !q.opportunityId
      ? null
      : await db.client.findUnique({
          where: { opportunityId: q.opportunityId },
          select: { id: true },
        });
  const parent: QuoteParent = q.clientId
    ? { clientId: q.clientId }
    : client
      ? { clientId: client.id }
      : q.opportunityId
        ? { opportunityId: q.opportunityId }
        : { leadId: q.leadId! };
  return createQuotation(user, parent, {
    date: todayIST(),
    validityDays: q.validityDays,
    toLine: q.toLine,
    schoolName: q.schoolName,
    address: q.address,
    items: q.items.map(editRow),
    services: quotedServices(q.services).map((x) => x.productId),
  });
}

export type SentVia = "download" | "whatsapp" | "email";

/** Records that the quotation went out; an early-stage deal moves to Proposal Sent. */
export async function markQuotationSent(user: SessionUser, id: string, via: SentVia, emailedTo?: string) {
  const q = await loadQuotation(user, id);
  const label = {
    download: "downloaded to send",
    whatsapp: "shared on WhatsApp",
    email: `emailed to ${emailedTo}`,
  }[via];
  await db.$transaction([
    db.quotation.update({
      where: { id },
      data: {
        status: "SENT",
        sentAt: q.sentAt ?? new Date(),
        sentVia: via,
        ...(emailedTo ? { emailedTo } : {}),
      },
    }),
    db.activity.create({
      data: {
        type: via === "email" ? "EMAIL" : via === "whatsapp" ? "WHATSAPP" : "NOTE",
        subject: `Quotation ${q.number} ${label}`,
        byId: user.id,
        opportunityId: q.opportunityId,
        clientId: q.clientId,
        leadId: q.opportunity?.leadId ?? q.leadId ?? null,
      },
    }),
    // Sending a quotation counts as contacting a new lead.
    ...(q.lead && !q.opportunityId && q.lead.status === "NEW" ? [db.lead.update({ where: { id: q.lead.id }, data: { status: "CONTACTED" as const } })] : []),
  ]);
  if (q.opportunity && (q.opportunity.stage === "INTERESTED" || q.opportunity.stage === "DEMO_SCHEDULED"))
    await moveOpportunity(user, q.opportunity.id, { stage: "PROPOSAL_SENT" });
  // First time it goes out: a reminder the day before the quotation expires.
  if (!q.sentAt && (await getFeatures()).quoteExpiry) {
    const validUntil = addDays(fromDbDate(q.date), q.validityDays);
    const remindOn = addDays(validUntil, -1);
    if (remindOn >= todayIST()) {
      const owner =
        q.opportunity?.ownerId ??
        (!q.opportunityId && !q.clientId ? q.lead?.assignedToId : null) ??
        (q.clientId
          ? (
              await db.client.findUnique({
                where: { id: q.clientId },
                select: { ownerId: true },
              })
            )?.ownerId
          : null);
      if (owner)
        await db.task.create({
          data: {
            type: "Call",
            title: `Quotation ${q.number} expires ${validUntil.split("-").reverse().join("/")}: follow up – ${q.schoolName}`,
            dueDate: toDbDate(remindOn),
            priority: "MEDIUM",
            isAuto: true,
            assigneeId: owner,
            createdById: user.id,
            opportunityId: q.opportunityId,
            clientId: q.opportunityId ? null : q.clientId,
            leadId: q.opportunityId || q.clientId ? null : q.leadId,
          },
        });
    }
  }
}

async function pdfData(q: Awaited<ReturnType<typeof loadQuotation>>, content: Awaited<ReturnType<typeof getQuotationContent>>): Promise<QuotationPdfData> {
  const [y, m, d] = fromDbDate(q.date).split("-");
  // R49: page 2 shows only the quoted kits (as changed for this school) and the other quoted lines.
  const lines = await quotationKitLines(q.id);
  const kits = lines.flatMap((l) => (l ? [l.kit] : []));
  return {
    kits,
    others: q.items.filter((_, i) => !lines[i]).map((i) => i.description),
    number: q.number,
    date: `${d}-${m}-${y}`,
    validityDays: q.validityDays,
    toLine: q.toLine,
    schoolName: q.schoolName,
    address: q.address,
    preparedBy: q.preparedBy.name,
    preparedByMobile: q.preparedBy.mobile,
    items: q.items.map((i) => {
      // R71: a kit with add-ons shows them separately under its line: the kit, then each add-on with MRP and price.
      const added = ((i.kit as KitCustom | null)?.added ?? []).filter((a) => a && typeof a.name === "string");
      const mrp = Number(i.mrp);
      const price = Number(i.price);
      const parts = added.length
        ? [
            { name: i.product?.name ?? "Kit", mrp: r2(mrp - added.reduce((t, a) => t + Number(a.mrp || 0), 0)), price: r2(price - added.reduce((t, a) => t + Number(a.sp || 0), 0)) },
            ...added.map((a) => ({ name: `+ ${a.name}`, mrp: Number(a.mrp || 0), price: Number(a.sp || 0) })),
          ]
        : undefined;
      return { description: i.description, mrp, price, parts, qty: i.qty };
    }),
    services: quotedServices(q.services).map((x) => ({ name: x.name, mrp: x.mrp })),
    content,
  };
}

export const pdfFileName = (number: string) => `Quotation-${number.replace(/\//g, "-")}.pdf`;

export async function quotationPdf(user: SessionUser, id: string) {
  const q = await loadQuotation(user, id);
  return {
    number: q.number,
    pdf: await renderQuotationPdf(await pdfData(q, await getQuotationContent())),
  };
}

/** For the WhatsApp link: anyone with the secret link may view that one PDF. */
export async function quotationPdfByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,}$/.test(token)) return null;
  const q = await db.quotation.findUnique({
    where: { shareToken: token },
    include: {
      opportunity: true,
      lead: { select: { id: true, status: true, assignedToId: true } },
      items: { orderBy: { sortOrder: "asc" }, include: { product: { select: { name: true } } } },
      preparedBy: true,
    },
  });
  if (!q || q.status !== "SENT") return null;
  return {
    number: q.number,
    pdf: await renderQuotationPdf(await pdfData(q, await getQuotationContent())),
  };
}

export async function emailQuotation(user: SessionUser, id: string, raw: unknown) {
  if (!isEmailConfigured()) throw new DomainError("Email sending isn't set up yet. Download or share on WhatsApp instead.");
  const d = parse(emailInput, raw);
  const q = await loadQuotation(user, id);
  const pdf = await renderQuotationPdf(await pdfData(q, await getQuotationContent()));
  try {
    await sendMail({
      to: d.to,
      cc: d.cc ?? undefined,
      replyTo: q.preparedBy.email,
      subject: `Quotation ${q.number} – Wonder Learning`,
      text: d.message,
      attachments: [
        {
          filename: pdfFileName(q.number),
          content: pdf,
          contentType: "application/pdf",
        },
      ],
    });
  } catch (e) {
    console.error(e);
    throw new DomainError("The email couldn't be sent. Check the address and try again, or download the PDF instead.");
  }
  await markQuotationSent(user, id, "email", d.to);
}
