import Link from "next/link";
import { notFound } from "next/navigation";
import { ExportButtons } from "@/components/export-buttons";
import { Empty, PageHeader } from "@/components/ui";
import { canManageFinance, canManageSettings } from "@/lib/permissions";
import { getFeatures } from "@/server/features";
import { BEFORE_DAYS, EVERY_DAYS, TEMPLATE_SAMPLES, TEMPLATE_TEXT, reminderLog } from "@/server/finance/reminders";
import { requireUser } from "@/server/session";
import { whatsappConfig } from "@/server/whatsapp";
import { CopyText, TestReminder } from "./client";

export const metadata = { title: "WhatsApp reminders" };

const at = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
const dmy = (s: string) => s.split("-").reverse().join("/");

// R63: automatic WhatsApp payment reminders: is it connected and on, what it sends and when, and what went out.
export default async function RemindersPage() {
  const user = await requireUser();
  if (!canManageFinance(user.role)) notFound();
  const [features, log] = await Promise.all([getFeatures(), reminderLog(user)]);
  const cfg = whatsappConfig();
  const checks: [boolean, string, React.ReactNode][] = [
    [!!cfg, "WhatsApp Business API connected", cfg ? `Sending number ID ${cfg.phoneNumberId.slice(0, 4)}…, template "${cfg.template}" (${cfg.lang})` : "Add WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Vercel (steps below)."],
    [!!process.env.CRON_SECRET, "Daily run set up", process.env.CRON_SECRET ? "Runs every day at about 10:00 AM." : "Add CRON_SECRET in Vercel (any long random text) so the daily run is allowed."],
    [
      features.autoReminders,
      "Switched on",
      features.autoReminders ? (
        "Settings → Features → Automatic WhatsApp payment reminders is on."
      ) : canManageSettings(user.role) ? (
        <>
          Off. Switch it on in <Link className="link" href="/admin/features">Settings → Features</Link> once the two lines above are ticked.
        </>
      ) : (
        "Off. Admin switches it on in Settings → Features."
      ),
    ],
  ];
  const live = checks.every((c) => c[0]);
  return (
    <>
      <PageHeader title="WhatsApp payment reminders" sub="Sent by the CRM itself from the company's WhatsApp Business number, without anyone pressing a button." />
      <div className="grid max-w-4xl gap-3">
        <div className="card p-4">
          <h2 className="text-lg">{live ? "Working: reminders go out every day" : "Not sending yet"}</h2>
          <ul className="mt-2 grid list-none gap-2 p-0">
            {checks.map(([ok, label, note]) => (
              <li key={label} className="flex gap-2">
                <span className={`pill ${ok ? "ok" : "warn"} shrink-0`}>{ok ? "✓" : "—"}</span>
                <span>
                  <b>{label}</b>
                  <span className="muted block text-sm">{note}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-4">
          <h2 className="text-lg">When reminders go</h2>
          <ul className="muted mt-1 list-disc pl-5">
            <li>{BEFORE_DAYS} days before an invoice&apos;s due date, on the due date, then every {EVERY_DAYS} days while it is unpaid.</li>
            <li>One message per school, covering all its unpaid invoices (total due, invoice numbers, how late, a link to the invoice PDF).</li>
            <li>To the school&apos;s payments contact (Client → Contacts, &ldquo;gets payment reminders&rdquo;), otherwise the school&apos;s mobile.</li>
            <li>Not counted as due: cheques waiting to clear and payments waiting for Accounts&apos; approval. Paid invoices stop by themselves.</li>
            <li>Pause one school (e.g. a dispute or a promise to pay): Client → Invoices &amp; payments → &ldquo;Automatic WhatsApp reminders: Pause&rdquo;.</li>
            <li>Every reminder is noted in the school&apos;s activity; a failed one is tried again the next day (up to 3 times).</li>
          </ul>
        </div>

        <div className="card p-4">
          <h2 className="text-lg">Send a test message</h2>
          <p className="muted mt-1 text-sm">Sends the reminder with sample details to one number, to check the connection and the approved message.</p>
          <TestReminder ready={!!cfg} />
        </div>

        <div className="card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg">Reminders sent</h2>
            <ExportButtons report="reminders" />
          </div>
          {!log.length ? (
            <Empty>No reminders yet.</Empty>
          ) : (
            <ul className="mt-2 grid list-none gap-2 p-0">
              {log.map((r) => (
                <li key={r.id} className="rounded-xl border border-[var(--line)] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link className="font-semibold" href={`/clients/${r.clientId}?tab=money`}>
                      {r.school}
                    </Link>
                    <span className={`pill ${r.status === "SENT" ? "ok" : "warn"}`}>{r.status === "SENT" ? "Sent" : `Not sent · ${r.attempts} tr${r.attempts === 1 ? "y" : "ies"}`}</span>
                  </div>
                  <div className="muted text-sm">
                    {r.invoice} · reminder for {dmy(r.scheduledFor)} · {at(r.at)}
                    {r.to ? ` · to ${r.to}` : ""}
                  </div>
                  {r.error ? <div className="text-sm text-[var(--bad,#b3261e)]">{r.error}</div> : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-4">
          <h2 className="text-lg">Setting up (one time)</h2>
          <ol className="muted mt-1 list-decimal pl-5">
            <li>
              Meta Business account → WhatsApp Manager: add the company&apos;s WhatsApp Business number (a number not used in the normal WhatsApp app) and
              verify the business.
            </li>
            <li>
              Message templates → Create: name <b>payment_reminder</b>, category <b>Utility</b>, language <b>English</b>, the text below (with the samples);
              wait for &ldquo;Approved&rdquo;.
            </li>
            <li>System users → generate a permanent access token with WhatsApp messaging permission; copy the number&apos;s Phone number ID.</li>
            <li>
              Vercel → Settings → Environment Variables: <b>WHATSAPP_TOKEN</b>, <b>WHATSAPP_PHONE_NUMBER_ID</b>, <b>CRON_SECRET</b> (any long random text),
              then Redeploy. Then <b>Send a test message</b> above and switch the feature on.
            </li>
          </ol>
          <p className="muted mt-2 text-sm">Full steps: Settings → Project documents → WhatsApp setup.</p>
          <h3 className="mt-3 text-base">Message text for the template</h3>
          <CopyText text={TEMPLATE_TEXT} />
          <h3 className="mt-3 text-base">Sample values Meta asks for</h3>
          <ol className="muted mt-1 list-decimal pl-5 text-sm">
            {TEMPLATE_SAMPLES.map((s, i) => (
              <li key={i}>
                {`{{${i + 1}}}`}: {s}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}
