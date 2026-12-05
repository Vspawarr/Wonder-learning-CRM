import { Empty, Pill } from "@/components/ui";
import { SUPPORT_CATEGORIES, SUPPORT_STATUS_LABEL } from "@/lib/portal";
import { requirePortal } from "@/server/portal/auth";
import { portalRequests } from "@/server/portal/school";
import { NewRequest } from "./form";

export const metadata = { title: "Support" };

const at = (s: string) => new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default async function PortalSupport() {
  const me = await requirePortal("support");
  const rows = await portalRequests(me);
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px]">Support</h1>
          <p className="muted">Material short or damaged, an order, an invoice or anything else: write to us here. Your Wonder Learning contact gets it at once.</p>
        </div>
        <NewRequest categories={[...SUPPORT_CATEGORIES]} />
      </div>
      {rows.length ? (
        <div className="flex flex-col gap-2">
          {rows.map((r) => (
            <div key={r.id} className="card">
              <div className="flex flex-wrap items-center gap-2">
                <b>
                  #{r.number} · {r.subject}
                </b>
                <Pill tone={r.status === "OPEN" ? "warn" : r.status === "ANSWERED" ? "info" : "ok"}>{SUPPORT_STATUS_LABEL[r.status]}</Pill>
              </div>
              <div className="small muted">
                {r.category} · {at(r.createdAt)}
                {r.by ? ` · ${r.by}` : ""}
              </div>
              <p className="mt-1 whitespace-pre-wrap">{r.message}</p>
              {r.reply ? (
                <div className="note mt-2">
                  <b>Wonder Learning{r.answeredAt ? ` · ${at(r.answeredAt)}` : ""}:</b>
                  <div className="whitespace-pre-wrap">{r.reply}</div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <Empty>No requests yet.</Empty>
        </div>
      )}
    </>
  );
}
