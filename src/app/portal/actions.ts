"use server";

// R64: actions of the school / parent portal. Each one checks the portal login itself (requirePortal); none of the
// CRM's actions (src/app/actions.ts) accept a portal login.
import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { signIn, signOut } from "@/auth";
import { DomainError } from "@/server/errors";
import { requirePortal } from "@/server/portal/auth";
import { changePortalPassword, raiseSupportRequest } from "@/server/portal/school";

export type PortalResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

async function guard<T>(fn: () => Promise<T>): Promise<PortalResult<T>> {
  try {
    const data = await fn();
    revalidatePath("/portal", "layout");
    return { ok: true, data };
  } catch (e) {
    if (e instanceof DomainError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function portalLogin(_: string | null, form: FormData): Promise<string | null> {
  try {
    await signIn("portal", { login: form.get("login"), password: form.get("password"), redirectTo: "/portal" });
    return null;
  } catch (e) {
    if (e instanceof AuthError) return "Login ID / mobile or password is incorrect, or access is switched off. After 5 wrong tries, wait 15 minutes.";
    throw e;
  }
}

export async function portalLogout() {
  await signOut({ redirectTo: "/portal/login" });
}

export async function raiseRequest(data: unknown) {
  const me = await requirePortal("support");
  return guard(() => raiseSupportRequest(me, data));
}

export async function changeMyPassword(data: unknown) {
  const me = await requirePortal(undefined, { allowPasswordChange: true });
  return guard(() => changePortalPassword(me, data));
}
