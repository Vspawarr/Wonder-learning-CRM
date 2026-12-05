// R64: signing in to the school / parent portal, and who is signed in. Portal logins live in PortalUser (not User), so
// nothing here can open the CRM; every portal page and file goes through requirePortal(), which also checks that the
// school's portal is still switched on (CRM → client → School portal) and that the feature is on.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { ALL_PORTAL_SECTIONS, type PortalSection } from "@/lib/portal";
import { getFeatures } from "../features";

export type PortalMe = {
  id: string;
  name: string;
  kind: "SCHOOL_ADMIN" | "TEACHER" | "PARENT";
  login: string;
  mustChangePassword: boolean;
  client: { id: string; schoolName: string; city: string; sections: PortalSection[]; hasLogo: boolean; owner: { name: string; mobile: string | null } };
};

/** The signed-in portal user (re-read every request: deactivating or switching the portal off takes effect at once). */
export const currentPortalUser = cache(async (): Promise<PortalMe | null> => {
  const session = await auth();
  if (!session?.user?.id || !session.user.portal) return null;
  const u = await db.portalUser.findUnique({
    where: { id: session.user.id },
    include: {
      client: {
        select: { id: true, schoolName: true, city: true, portalEnabled: true, portalSections: true, logo: { select: { id: true } }, owner: { select: { name: true, mobile: true } } },
      },
    },
  });
  if (!u || !u.active || !u.client.portalEnabled || !(await getFeatures()).portal) return null;
  return {
    id: u.id,
    name: u.name,
    kind: u.kind,
    login: u.login,
    mustChangePassword: u.mustChangePassword,
    client: {
      id: u.client.id,
      schoolName: u.client.schoolName,
      city: u.client.city,
      sections: ALL_PORTAL_SECTIONS.filter((s) => u.client.portalSections.includes(s)),
      hasLogo: !!u.client.logo,
      owner: u.client.owner,
    },
  };
});

/** For portal pages: the signed-in user, sent to sign in otherwise; `section` must be allowed for the school. */
export async function requirePortal(section?: PortalSection, o: { allowPasswordChange?: boolean } = {}): Promise<PortalMe> {
  const me = await currentPortalUser();
  if (!me) redirect("/portal/login");
  if (me.mustChangePassword && !o.allowPasswordChange) redirect("/portal/account?first=1");
  if (section && !me.client.sections.includes(section)) redirect("/portal");
  return me;
}
