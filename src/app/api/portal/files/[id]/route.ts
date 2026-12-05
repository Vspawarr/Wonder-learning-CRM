// R64: a document of the signed-in school (Documents section only).
import { NotFoundError } from "@/server/errors";
import { currentPortalUser } from "@/server/portal/auth";
import { portalFile } from "@/server/portal/school";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await currentPortalUser();
  if (!me || me.mustChangePassword || !me.client.sections.includes("documents")) return new Response("Not allowed", { status: 403 });
  try {
    const f = await portalFile(me, (await params).id);
    const download = new URL(req.url).searchParams.has("download");
    // Only pictures and PDFs open in the browser; anything else downloads (never runs as a page).
    const inline = !download && /^(image\/(png|jpeg|webp|gif)|application\/pdf)$/.test(f.contentType);
    return new Response(new Uint8Array(f.data), {
      headers: {
        "Content-Type": inline ? f.contentType : "application/octet-stream",
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${f.fileName.replace(/["\r\n]/g, "")}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    if (e instanceof NotFoundError) return new Response("Not found", { status: 404 });
    throw e;
  }
}
