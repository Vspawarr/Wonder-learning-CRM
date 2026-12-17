import Link from "next/link";
import { notFound } from "next/navigation";
import { ExportButtons } from "@/components/export-buttons";
import { Card, Empty, PageHeader, Table } from "@/components/ui";
import { isProductionOnly } from "@/lib/permissions";
import { getFeatures } from "@/server/features";
import { requireUser } from "@/server/session";
import { recentVisits } from "@/server/visits";
import { VisitFinder } from "./finder";

export const metadata = { title: "School visits" };

const dmy = (s: string) => s.split("-").reverse().join("/");
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });

/** R70: look up any school before visiting, log a visit on any school, and see the team's recent visits. */
export default async function VisitsPage({ searchParams }: { searchParams: Promise<{ days?: string; mine?: string }> }) {
  const user = await requireUser();
  if (isProductionOnly(user.role) || !(await getFeatures()).visits) notFound();
  const sp = await searchParams;
  const days = [1, 7, 30].includes(Number(sp.days)) ? Number(sp.days) : 7;
  const mine = sp.mine === "1";
  const rows = await recentVisits(user, { days, mine });
  const href = (d: number, m: boolean) => `/visits?days=${d}${m ? "&mine=1" : ""}`;

  return (
    <>
      <PageHeader
        title="School visits"
        sub="Before going to a school, check if it's already in the CRM, whose school it is and who visited it last. Log every visit, even to someone else's school: it stays theirs and they get an alert."
      />
      <VisitFinder />
      <Card
        title={
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>Recent visits by the team ({rows.length})</span>
            <ExportButtons report="visits" />
          </span>
        }
      >
        <div className="mb-3 flex flex-wrap gap-2">
          <div className="chips" role="group" aria-label="Period">
            {[
              [1, "Today"],
              [7, "7 days"],
              [30, "30 days"],
            ].map(([d, label]) => (
              <Link key={d} className={`chip no-underline ${days === d ? "on" : ""}`} href={href(Number(d), mine)} scroll={false}>
                {label}
              </Link>
            ))}
          </div>
          <Link className={`chip no-underline ${mine ? "on" : ""}`} href={href(days, !mine)} scroll={false}>
            Only my visits
          </Link>
        </div>
        <div className="hidden min-[901px]:block">
          <Table head={["Date", "School", "Area / City", "Visited by", "School owner", "Remarks"]} empty="No school visits in this period.">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">
                  {dmy(r.date)} <span className="small faint">{time(r.at)}</span>
                </td>
                <td>{r.href ? <Link href={r.href}>{r.schoolName}</Link> : <b>{r.schoolName}</b>}</td>
                <td>{[r.area, r.city].filter(Boolean).join(", ")}</td>
                <td>{r.by}</td>
                <td>{r.owner}</td>
                <td className="small">{r.remarks ?? <span className="faint">—</span>}</td>
              </tr>
            ))}
          </Table>
        </div>
        <div className="flex flex-col gap-2 min-[901px]:hidden">
          {rows.map((r) => (
            <div key={r.id} className="rounded-lg border border-line p-3">
              <div className="flex items-start justify-between gap-2">
                <b className="min-w-0">{r.href ? <Link href={r.href}>{r.schoolName}</Link> : r.schoolName}</b>
                <span className="small muted whitespace-nowrap">
                  {dmy(r.date)} {time(r.at)}
                </span>
              </div>
              <div className="small muted">{[r.area, r.city].filter(Boolean).join(", ")}</div>
              <div className="small mt-1">
                Visited by <b>{r.by}</b> · owner {r.owner}
              </div>
              {r.remarks ? <div className="small mt-1">{r.remarks}</div> : null}
            </div>
          ))}
          {!rows.length ? <Empty>No school visits in this period.</Empty> : null}
        </div>
      </Card>
    </>
  );
}
