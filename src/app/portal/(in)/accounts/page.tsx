import { Empty, Pill } from "@/components/ui";
import { dmy, inrExact } from "@/lib/format";
import { requirePortal } from "@/server/portal/auth";
import { portalAccounts } from "@/server/portal/school";

export const metadata = { title: "Invoices & payments" };

const STATE = { UNPAID: ["Unpaid", "warn"], PARTIAL: ["Part paid", "warn"], OVERDUE: ["Overdue", "bad"], PAID: ["Paid", "ok"], CANCELLED: ["Cancelled", "mute"] } as const;

export default async function PortalAccounts() {
  const me = await requirePortal("accounts");
  const a = await portalAccounts(me);
  const due = a.invoices.reduce((t, i) => t + i.payable, 0);
  return (
    <>
      <h1 className="mb-3 text-[22px]">Invoices & payments</h1>
      <div className="card mb-3">
        <div className="small muted">Amount due now</div>
        <div className="text-[26px] font-bold">{inrExact(Math.round(due * 100) / 100)}</div>
        <div className="small muted">Cheques given but not yet cleared, and payments being checked, are not counted as due.</div>
      </div>

      <h2 className="mb-2 text-lg">Invoices</h2>
      {a.invoices.length ? (
        <div className="mb-5 flex flex-col gap-2">
          {[...a.invoices].reverse().map((i) => (
            <div key={i.id} className="card flex flex-wrap items-center gap-x-4 gap-y-1">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <b>{i.number}</b>
                  <Pill tone={STATE[i.state][1]}>{i.state === "OVERDUE" ? `Overdue ${i.daysOverdue} day${i.daysOverdue === 1 ? "" : "s"}` : STATE[i.state][0]}</Pill>
                </div>
                <div className="small muted">
                  {dmy(i.date)} · due {dmy(i.dueDate)} · total {inrExact(i.total)} · paid {inrExact(i.paid)}
                </div>
              </div>
              <b className={i.state === "OVERDUE" ? "text-coral" : ""}>{inrExact(i.balance)}</b>
              <a className="btn sm" href={i.link} target="_blank" rel="noreferrer">
                View PDF
              </a>
            </div>
          ))}
        </div>
      ) : (
        <div className="card mb-5">
          <Empty>No invoices yet.</Empty>
        </div>
      )}

      <h2 className="mb-2 text-lg">Payments & receipts</h2>
      {a.payments.length ? (
        <div className="mb-5 flex flex-col gap-2">
          {a.payments.map((p) => (
            <div key={p.id} className="card flex flex-wrap items-center gap-x-4 gap-y-1">
              <div className="min-w-0 flex-1">
                <b>Receipt {p.number}</b>
                <div className="small muted">
                  {dmy(p.date)} · {p.mode}
                  {p.against ? ` · for ${p.against}` : " · advance"}
                  {p.cleared ? "" : " · cheque not cleared yet"}
                </div>
              </div>
              <b>{inrExact(p.amount)}</b>
              <a className="btn sm" href={p.link} target="_blank" rel="noreferrer">
                Receipt
              </a>
            </div>
          ))}
        </div>
      ) : (
        <div className="card mb-5">
          <Empty>No payments recorded yet.</Empty>
        </div>
      )}

      {a.quotations.length ? (
        <>
          <h2 className="mb-2 text-lg">Quotations</h2>
          <div className="flex flex-col gap-2">
            {a.quotations.map((q) => (
              <div key={q.id} className="card flex flex-wrap items-center gap-x-4 gap-y-1">
                <div className="min-w-0 flex-1">
                  <b>{q.number}</b>
                  <div className="small muted">{dmy(q.date)}</div>
                </div>
                <a className="btn sm" href={q.link} target="_blank" rel="noreferrer">
                  View PDF
                </a>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
