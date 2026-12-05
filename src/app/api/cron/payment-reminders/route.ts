// R63: run once a day by Vercel Cron (vercel.json, about 10:00 IST). Vercel sends "Authorization: Bearer <CRON_SECRET>"
// when the CRON_SECRET environment variable is set; anything else is refused.
import { timingSafeEqual } from "crypto";
import { runPaymentReminders } from "@/server/finance/reminders";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function allowed(header: string | null) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!allowed(req.headers.get("authorization"))) return Response.json({ error: "Not allowed." }, { status: 401 });
  const baseUrl = process.env.APP_URL?.replace(/\/$/, "") || new URL(req.url).origin;
  const summary = await runPaymentReminders({ baseUrl });
  console.log("payment reminders", JSON.stringify({ ran: summary.ran, reason: summary.reason, sent: summary.sent, failed: summary.failed }));
  return Response.json(summary);
}
