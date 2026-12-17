"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, Modal, useAction } from "@/components/client";
import { DateInput } from "@/components/date-input";
import { Icon } from "@/components/icons";
import { Pill } from "@/components/ui";
import { logSchoolVisit, schoolLookup } from "@/app/actions";
import { todayIST } from "@/lib/dates";
import type { SchoolHit } from "@/server/visits";

const dmy = (s: string) => s.split("-").reverse().join("/");

/** R70: search every school in the CRM (name, area or city) and log a visit on it. */
export function VisitFinder() {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SchoolHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searching, start] = useTransition();
  const [logging, setLogging] = useState<SchoolHit | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) return;
    const t = setTimeout(
      () =>
        start(async () => {
          const r = await schoolLookup(text);
          if (r.ok) {
            setHits(r.data ?? []);
            setError(null);
          } else setError(r.error);
        }),
      300,
    );
    return () => clearTimeout(t);
  }, [q, version]);

  const today = todayIST();
  // Results only while at least two letters are typed.
  const shown = q.trim().length >= 2 ? hits : null;
  return (
    <div className="card">
      <h2>Is this school already in the CRM?</h2>
      <label className="small muted" htmlFor="visit-q">
        Type the school name, area or city
      </label>
      <div className="relative mt-1">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink3">
          <Icon name="search" size={16} />
        </span>
        <input
          id="visit-q"
          className="in pl-9"
          placeholder="e.g. Little Stars, Baner, Pune"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {error ? <p className="small mt-2 text-coral">{error}</p> : null}
      {searching && !shown ? <p className="small muted mt-2">Searching…</p> : null}
      {shown ? (
        <div className="mt-3 flex flex-col gap-2">
          {shown.map((h) => {
            const visitedToday = h.lastVisit?.date === today;
            return (
              <div key={h.key} className={`rounded-lg border p-3 ${visitedToday ? "border-coral bg-surf2" : "border-line"}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <b>{h.schoolName}</b>
                    <div className="small muted">
                      {h.code} · {[h.area, h.city].filter(Boolean).join(", ")}
                    </div>
                  </div>
                  <Pill>{h.status}</Pill>
                </div>
                <div className="small mt-1.5">
                  Owner: <b>{h.mine ? "You" : h.owner}</b>
                </div>
                <div className={`small mt-0.5 ${visitedToday ? "font-semibold text-coral" : "muted"}`}>
                  {h.lastVisit
                    ? `${visitedToday ? "Visited today" : `Last visit ${dmy(h.lastVisit.date)}`} by ${h.lastVisit.by} · ${h.visits} visit${h.visits === 1 ? "" : "s"} in all${
                        h.visitors.length > 1 ? ` (${h.visitors.map((v) => `${v.name} ×${v.count}`).join(", ")})` : ""
                      }`
                    : "No visit logged yet."}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button className="btn sm pri" onClick={() => setLogging(h)}>
                    <Icon name="pin" size={14} /> Log my visit
                  </button>
                  {h.href ? (
                    <Link className="btn sm" href={h.href}>
                      Open
                    </Link>
                  ) : null}
                </div>
              </div>
            );
          })}
          {!shown.length ? (
            <div className="rounded-lg border border-dashed border-line p-3">
              <p className="small">No school matches &quot;{q.trim()}&quot;. It isn&apos;t in the CRM yet.</p>
              <Link className="btn sm mt-2" href="/leads?new=visit">
                <Icon name="plus" size={14} /> Add it as a new lead
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
      {logging ? (
        <LogVisit
          school={logging}
          onClose={() => setLogging(null)}
          onDone={() => {
            setLogging(null);
            setVersion((v) => v + 1);
          }}
        />
      ) : null}
    </div>
  );
}

function LogVisit({ school, onClose, onDone }: { school: SchoolHit; onClose: () => void; onDone: () => void }) {
  const [date, setDate] = useState(todayIST());
  const [remarks, setRemarks] = useState("");
  const { pending, run } = useAction();
  const router = useRouter();
  return (
    <Modal
      title={`Log visit: ${school.schoolName}`}
      sub={school.mine ? "Your school. The visit goes into its history." : `${school.owner}'s school. It stays theirs; they see your visit in the history and get an alert.`}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn pri"
            disabled={pending}
            onClick={() =>
              run(() => logSchoolVisit({ school: school.key, date, remarks }), {
                success: "Visit logged.",
                onDone: () => {
                  router.refresh();
                  onDone();
                },
              })
            }
          >
            {pending ? "Saving…" : "Save visit"}
          </button>
        </>
      }
    >
      <Field label="Visit date" htmlFor="v-date">
        <DateInput id="v-date" value={date} onChange={setDate} />
      </Field>
      <Field label="Remarks" htmlFor="v-remarks">
        <textarea
          className="ta"
          id="v-remarks"
          rows={3}
          placeholder="Who you met, what was discussed, what's next"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />
      </Field>
    </Modal>
  );
}
