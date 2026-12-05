// R64: the signed-in school's own logo (R51), for the portal header.
import { db } from "@/lib/db";
import { currentPortalUser } from "@/server/portal/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const me = await currentPortalUser();
  if (!me) return new Response("Not signed in", { status: 401 });
  const l = await db.schoolLogo.findFirst({ where: { clientId: me.client.id } });
  if (!l) return new Response("No logo", { status: 404 });
  return new Response(new Uint8Array(l.data), { headers: { "Content-Type": l.contentType, "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" } });
}
