// The school's logo from the client page (Documents tab). The same logo is used on the PO template (R51), the school
// portal (R64) and the ID card / book cover designers (R57), because it is kept on the school's client and lead.
import { revalidatePath } from "next/cache";
import { DomainError, NotFoundError } from "@/server/errors";
import { LOGO_MAX_BYTES, clientLogo, removeClientLogo, saveClientLogo } from "@/server/school-logo";
import { currentUser } from "@/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Please sign in.", { status: 401 });
  try {
    const l = await clientLogo(user, (await params).id);
    if (!l) return new Response("No logo", { status: 404 });
    return new Response(new Uint8Array(l.data), { headers: { "Content-Type": l.contentType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (e) {
    if (e instanceof NotFoundError) return new Response("Not found", { status: 404 });
    throw e;
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return Response.json({ ok: false, error: "Please sign in." }, { status: 401 });
  try {
    const file = (await req.formData()).get("file");
    if (!(file instanceof File)) return Response.json({ ok: false, error: "Choose the logo to upload." });
    if (file.size > LOGO_MAX_BYTES) return Response.json({ ok: false, error: "The logo is larger than 2 MB. Please upload a smaller picture." });
    await saveClientLogo(user, (await params).id, { name: file.name, type: file.type, bytes: new Uint8Array(await file.arrayBuffer()) });
    revalidatePath("/", "layout");
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof DomainError || e instanceof NotFoundError) return Response.json({ ok: false, error: e.message });
    console.error(e);
    return Response.json({ ok: false, error: "The upload failed. Please try again." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return Response.json({ ok: false, error: "Please sign in." }, { status: 401 });
  try {
    await removeClientLogo(user, (await params).id);
    revalidatePath("/", "layout");
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof DomainError || e instanceof NotFoundError) return Response.json({ ok: false, error: e.message });
    throw e;
  }
}
