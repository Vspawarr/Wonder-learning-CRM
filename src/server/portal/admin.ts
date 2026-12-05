// R64: giving and controlling portal access from the CRM (client page → School portal). Admin / Director / Sales Head
// manage it; the school's salesperson can see it. Passwords are generated here, shown once, and stored only as a hash.
import bcrypt from "bcryptjs";
import { randomInt } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { normalizeMobile } from "@/lib/phone";
import { ALL_PORTAL_SECTIONS } from "@/lib/portal";
import { seesAllSales, type SessionUser } from "@/lib/permissions";
import { clientScope } from "../access";
import { DomainError, NotFoundError } from "../errors";
import { getFeatures } from "../features";
import { optMobileField, parse } from "../validation";

export const canManagePortal = (u: SessionUser) => seesAllSales(u.role);

function assertManager(u: SessionUser) {
  if (!canManagePortal(u)) throw new DomainError("Only Admin, Director or Sales Head can give or change portal access.");
}

async function loadClient(user: SessionUser, clientId: string) {
  const c = await db.client.findFirst({ where: { id: clientId, ...clientScope(user) }, select: { id: true, number: true, schoolName: true } });
  if (!c) throw new NotFoundError("Client");
  return c;
}

/** Easy to read out and type: no 0/O, 1/l/I. */
export function newPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyz";
  const digits = "23456789";
  const pick = (set: string, n: number) => Array.from({ length: n }, () => set[randomInt(set.length)]).join("");
  return `${pick(letters, 1).toUpperCase()}${pick(letters, 4)}-${pick(digits, 4)}`;
}

/** "Sunshine Kids Preschool", C-104 → "sunshinekids.104". */
export function loginFor(schoolName: string, number: number) {
  const words = schoolName.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w && !["the", "school", "preschool", "pre", "play", "and", "of"].includes(w));
  return `${(words.slice(0, 2).join("") || "school").slice(0, 16)}.${number}`;
}

export async function portalInfo(user: SessionUser, clientId: string) {
  await loadClient(user, clientId);
  const [c, users, requests] = await Promise.all([
    db.client.findUniqueOrThrow({ where: { id: clientId }, select: { portalEnabled: true, portalSections: true } }),
    db.portalUser.findMany({ where: { clientId }, orderBy: { createdAt: "asc" }, select: { id: true, kind: true, name: true, login: true, mobile: true, active: true, lastLoginAt: true, mustChangePassword: true } }),
    db.supportRequest.findMany({
      where: { clientId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { portalUser: { select: { name: true } }, answeredBy: { select: { name: true } } },
    }),
  ]);
  return {
    enabled: c.portalEnabled,
    sections: c.portalSections,
    manage: canManagePortal(user),
    users: users.map((u) => ({ ...u, lastLoginAt: u.lastLoginAt?.toISOString() ?? null })),
    requests: requests.map((r) => ({
      id: r.id,
      number: r.number,
      category: r.category,
      subject: r.subject,
      message: r.message,
      status: r.status,
      reply: r.reply,
      by: r.portalUser?.name ?? "School",
      answeredBy: r.answeredBy?.name ?? null,
      createdAt: r.createdAt.toISOString(),
      answeredAt: r.answeredAt?.toISOString() ?? null,
    })),
  };
}

const settingsInput = z.object({ enabled: z.boolean(), sections: z.array(z.enum(ALL_PORTAL_SECTIONS as [string, ...string[]])).max(10) });

export async function setPortalSettings(user: SessionUser, clientId: string, raw: unknown) {
  assertManager(user);
  if (!(await getFeatures()).portal) throw new DomainError("The school portal is switched off in Settings → Features.");
  const d = parse(settingsInput, raw);
  const c = await loadClient(user, clientId);
  const before = await db.client.findUniqueOrThrow({ where: { id: clientId }, select: { portalEnabled: true } });
  await db.$transaction([
    db.client.update({ where: { id: c.id }, data: { portalEnabled: d.enabled, portalSections: d.sections } }),
    db.activity.create({
      data: {
        type: "SYSTEM",
        subject:
          before.portalEnabled !== d.enabled
            ? `School portal ${d.enabled ? "switched on" : "switched off (the school can't sign in)"}`
            : `School portal sections changed: ${d.sections.join(", ") || "none"}`,
        byId: user.id,
        clientId,
      },
    }),
  ]);
}

const loginInput = z.object({ name: z.string().trim().min(2, "Enter the person's name.").max(120), mobile: optMobileField });

/** A school login (the school's admin / principal / office). Returns the login ID and the first password, shown once. */
export async function createSchoolLogin(user: SessionUser, clientId: string, raw: unknown) {
  assertManager(user);
  const d = parse(loginInput, raw);
  const c = await loadClient(user, clientId);
  const base = loginFor(c.schoolName, c.number);
  let login = base;
  for (let i = 2; await db.portalUser.findUnique({ where: { login } }); i++) login = `${base}-${i}`;
  const password = newPassword();
  await db.$transaction([
    db.portalUser.create({
      data: { kind: "SCHOOL_ADMIN", name: d.name, login, mobile: d.mobile ? normalizeMobile(d.mobile) : null, passwordHash: await bcrypt.hash(password, 10), clientId, createdById: user.id },
    }),
    db.activity.create({ data: { type: "SYSTEM", subject: `School portal login created for ${d.name} (${login})`, byId: user.id, clientId } }),
  ]);
  return { login, password };
}

async function loadPortalUser(user: SessionUser, id: string) {
  const u = await db.portalUser.findFirst({ where: { id, client: clientScope(user) } });
  if (!u) throw new NotFoundError("Login");
  return u;
}

export async function resetPortalPassword(user: SessionUser, id: string) {
  assertManager(user);
  const u = await loadPortalUser(user, id);
  const password = newPassword();
  await db.$transaction([
    db.portalUser.update({ where: { id }, data: { passwordHash: await bcrypt.hash(password, 10), mustChangePassword: true, failedLogins: 0, lockedUntil: null } }),
    db.activity.create({ data: { type: "SYSTEM", subject: `School portal password reset for ${u.name} (${u.login})`, byId: user.id, clientId: u.clientId } }),
  ]);
  return { login: u.login, password };
}

export async function setPortalUserActive(user: SessionUser, id: string, active: boolean) {
  assertManager(user);
  const u = await loadPortalUser(user, id);
  await db.$transaction([
    db.portalUser.update({ where: { id }, data: { active } }),
    db.activity.create({ data: { type: "SYSTEM", subject: `School portal login ${u.login} ${active ? "switched on" : "switched off"}`, byId: user.id, clientId: u.clientId } }),
  ]);
}

const answerInput = z.object({ reply: z.string().trim().max(2000).nullish(), status: z.enum(["ANSWERED", "CLOSED", "OPEN"]) });

/** Answer / close a school's support request (anyone who can see the client). */
export async function answerSupport(user: SessionUser, id: string, raw: unknown) {
  const d = parse(answerInput, raw);
  const r = await db.supportRequest.findFirst({ where: { id, client: clientScope(user) } });
  if (!r) throw new NotFoundError("Request");
  if (d.status === "ANSWERED" && !d.reply) throw new DomainError("Write the answer for the school.");
  await db.$transaction(async (tx) => {
    await tx.supportRequest.update({
      where: { id },
      data: { status: d.status, ...(d.reply ? { reply: d.reply, answeredById: user.id, answeredAt: new Date() } : {}) },
    });
    // The to-do made when the school raised it is done once answered or closed.
    if (d.status !== "OPEN") await tx.task.updateMany({ where: { clientId: r.clientId, status: "OPEN", title: { startsWith: `Support request #${r.number}` } }, data: { status: "DONE", completedAt: new Date() } });
    await tx.activity.create({
      data: { type: "NOTE", subject: `Support request #${r.number} ${d.status === "CLOSED" ? "closed" : d.status === "OPEN" ? "reopened" : "answered"}`, summary: d.reply ?? null, byId: user.id, clientId: r.clientId },
    });
  });
}
