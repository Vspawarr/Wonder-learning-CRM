import { Pill } from "@/components/ui";
import { TRACK_STAGE_LABEL, type orderTracker } from "@/server/tracker";

type Row = Awaited<ReturnType<typeof orderTracker>>["rows"][number];
const TONE = { SO: "warn", PRODUCTION: "grape", DISPATCH: "info", TRANSIT: "info", INVOICE: "warn", PAYMENT: "bad", DONE: "ok", CANCELLED: "mute" } as const;
/** The school's view of a stage (the CRM's labels speak to Wonder Learning's team). */
const SCHOOL_STAGE: Partial<Record<Row["stage"], string>> = { SO: "Order received", PAYMENT: "Payment due", INVOICE: "Being invoiced" };

/** R64: one order, step by step, as the school sees it (no internal "next step" notes, no salesperson links). */
export function OrderCard({ r }: { r: Row }) {
  return (
    <div className="card trk">
      <div className="flex flex-wrap items-center gap-2">
        <b className="text-[16px]">{r.ref}</b>
        <Pill tone={TONE[r.stage]}>{SCHOOL_STAGE[r.stage] ?? TRACK_STAGE_LABEL[r.stage]}</Pill>
      </div>
      <ol className="trk-steps">
        {r.steps.map((s) => (
          <li key={s.title} className={`trk-step ${s.state}`}>
            <span className="trk-dot" aria-hidden>
              {s.state === "done" ? "✓" : ""}
            </span>
            <b>{s.title}</b>
            {s.lines.map((l, i) => (
              <span key={i} className="small block">
                {l}
              </span>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}
