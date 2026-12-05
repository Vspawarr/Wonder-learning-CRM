// R64: checking a portal login's password (used by src/auth.ts). Kept apart from the page helpers in ./auth.ts.
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { normalizeMobile } from "@/lib/phone";
import { getFeatures } from "../features";

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
const DUMMY_HASH = "$2b$12$jXVNtennytXKw44xTl8DEe8rGPgqRhs5lSWy/8Q2xnMDGmrOMqsKm";

const input = z.object({ login: z.string().trim().min(1).max(120), password: z.string().min(1).max(200) });

/** The portal user's id when the login ID (or registered mobile) and password are right, else null. */
export async function portalSignIn(raw: unknown): Promise<string | null> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return null;
  const login = parsed.data.login.toLowerCase();
  const mobile = normalizeMobile(login);
  const candidates = await db.portalUser.findMany({
    where: { OR: [{ login }, ...(/^\d{10}$/.test(mobile) ? [{ mobile }] : [])] },
    include: { client: { select: { portalEnabled: true } } },
    take: 2,
  });
  // A mobile shared by two logins is ambiguous: they must use the login ID.
  const u = candidates.length === 1 ? candidates[0] : (candidates.find((c) => c.login === login) ?? null);
  const ok = await bcrypt.compare(parsed.data.password, u?.passwordHash ?? DUMMY_HASH);
  if (!u) return null;
  if (u.lockedUntil && u.lockedUntil > new Date()) return null;
  if (!ok) {
    const n = await db.portalUser.update({ where: { id: u.id }, data: { failedLogins: { increment: 1 } }, select: { failedLogins: true } });
    if (n.failedLogins >= MAX_FAILED) await db.portalUser.update({ where: { id: u.id }, data: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } });
    return null;
  }
  if (!u.active || !u.client.portalEnabled || !(await getFeatures()).portal) return null;
  await db.portalUser.update({ where: { id: u.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  return u.id;
}

