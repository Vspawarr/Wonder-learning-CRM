// R51: the school's own logo, printed on its PO template. Stored once per school: on the lead and, when
// the school is (or becomes) a client, on the client too, so every later PO template for the school has it.
import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/permissions";
import { clientScope } from "./access";
import { DomainError, NotFoundError } from "./errors";
import { loadQuotation } from "./quotation/service";

export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
/** The PDF library prints PNG and JPG only. */
export const LOGO_TYPES: Record<string, "png" | "jpg"> = { "image/png": "png", "image/jpeg": "jpg" };

/** The school behind a quotation: its client (deal won, client quote or renewal) and its lead. */
async function schoolOf(q: { leadId: string | null; clientId: string | null; opportunityId: string | null }) {
  const opp = q.opportunityId
    ? await db.opportunity.findUnique({ where: { id: q.opportunityId }, select: { leadId: true, renewalOfId: true, client: { select: { id: true } } } })
    : null;
  const clientId = q.clientId ?? opp?.client?.id ?? opp?.renewalOfId ?? null;
  const leadId =
    q.leadId ??
    opp?.leadId ??
    (clientId ? (await db.client.findUnique({ where: { id: clientId }, select: { opportunity: { select: { leadId: true } } } }))?.opportunity.leadId : null) ??
    null;
  return { clientId, leadId };
}

async function findLogo(school: { clientId: string | null; leadId: string | null }) {
  const or = [...(school.clientId ? [{ clientId: school.clientId }] : []), ...(school.leadId ? [{ leadId: school.leadId }] : [])];
  if (!or.length) return null;
  const rows = await db.schoolLogo.findMany({ where: { OR: or } });
  return rows.find((r) => school.clientId && r.clientId === school.clientId) ?? rows[0] ?? null;
}

/** The logo for a quotation's school, for the PO template (no access check: callers have already loaded the quotation). */
export async function logoForQuotation(q: { leadId: string | null; clientId: string | null; opportunityId: string | null }) {
  const l = await findLogo(await schoolOf(q));
  return l ? { data: Buffer.from(l.data), format: LOGO_TYPES[l.contentType] ?? "png" } : null;
}

export async function schoolLogo(user: SessionUser, quotationId: string) {
  const l = await findLogo(await schoolOf(await loadQuotation(user, quotationId)));
  if (!l) throw new DomainError("No logo has been uploaded for this school.");
  return l;
}

type School = { clientId: string | null; leadId: string | null };

/** One logo per school, kept on its client and its lead, so the PO template, portal and designers all find it. */
async function storeLogo(user: SessionUser, school: School, file: { name: string; type: string; bytes: Uint8Array }) {
  if (!school.clientId && !school.leadId) throw new DomainError("This isn't linked to a school.");
  if (!LOGO_TYPES[file.type]) throw new DomainError("Upload the logo as a PNG or JPG picture.");
  if (!file.bytes.length) throw new DomainError("The file is empty.");
  if (file.bytes.length > LOGO_MAX_BYTES) throw new DomainError("The logo is larger than 2 MB. Please upload a smaller picture.");
  const data = {
    fileName: file.name.slice(0, 200) || "logo",
    contentType: file.type,
    size: file.bytes.length,
    data: Buffer.from(file.bytes),
    uploadedById: user.id,
    uploadedAt: new Date(),
  };
  // Replace what the client or the lead already has.
  await db.$transaction(async (tx) => {
    const or = [...(school.clientId ? [{ clientId: school.clientId }] : []), ...(school.leadId ? [{ leadId: school.leadId }] : [])];
    await tx.schoolLogo.deleteMany({ where: { OR: or } });
    await tx.schoolLogo.create({ data: { ...data, clientId: school.clientId, leadId: school.leadId } });
    if (school.clientId)
      await tx.activity.create({ data: { type: "SYSTEM", subject: `School logo uploaded (${data.fileName})`, byId: user.id, clientId: school.clientId } });
  });
}

async function dropLogo(school: School) {
  const or = [...(school.clientId ? [{ clientId: school.clientId }] : []), ...(school.leadId ? [{ leadId: school.leadId }] : [])];
  if (or.length) await db.schoolLogo.deleteMany({ where: { OR: or } });
}

export async function saveSchoolLogo(user: SessionUser, quotationId: string, file: { name: string; type: string; bytes: Uint8Array }) {
  await storeLogo(user, await schoolOf(await loadQuotation(user, quotationId)), file);
}

export async function removeSchoolLogo(user: SessionUser, quotationId: string) {
  await dropLogo(await schoolOf(await loadQuotation(user, quotationId)));
}

/* ---------- from the client page (Documents tab, owner 8 Dec) ---------- */

async function clientSchool(user: SessionUser, clientId: string): Promise<School> {
  const c = await db.client.findFirst({ where: { id: clientId, ...clientScope(user) }, select: { id: true, opportunity: { select: { leadId: true } } } });
  if (!c) throw new NotFoundError("Client");
  return { clientId: c.id, leadId: c.opportunity.leadId };
}

export async function clientLogo(user: SessionUser, clientId: string) {
  return findLogo(await clientSchool(user, clientId));
}

export async function saveClientLogo(user: SessionUser, clientId: string, file: { name: string; type: string; bytes: Uint8Array }) {
  await storeLogo(user, await clientSchool(user, clientId), file);
}

export async function removeClientLogo(user: SessionUser, clientId: string) {
  const school = await clientSchool(user, clientId);
  await dropLogo(school);
  await db.activity.create({ data: { type: "SYSTEM", subject: "School logo removed", byId: user.id, clientId } });
}
