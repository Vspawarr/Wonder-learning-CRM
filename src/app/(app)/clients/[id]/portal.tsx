"use client";

// R64: CRM → client → School portal: give the school its own login, choose what it sees, answer its requests.
import { useState } from "react";
import { answerSupport, createSchoolLogin, resetPortalPassword, setPortalSettings, setPortalUserActive } from "@/app/actions";
import { Field, Modal, useAction, useToast } from "@/components/client";
import { Pill } from "@/components/ui";
import { openWhatsApp } from "@/lib/phone";
import { ALL_PORTAL_SECTIONS, PORTAL_SECTIONS, SUPPORT_STATUS_LABEL } from "@/lib/portal";
import type { portalInfo } from "@/server/portal/admin";

type Info = Awaited<ReturnType<typeof portalInfo>>;
const at = (s: string | null) => (s ? new Date(s).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "never");

export function PortalCard({ clientId, schoolName, mobile, contactName, info }: { clientId: string; schoolName: string; mobile: string; contactName: string; info: Info }) {
  const [enabled, setEnabled] = useState(info.enabled);
  const [sections, setSections] = useState<string[]>(info.sections);
  const [adding, setAdding] = useState(false);
  const [creds, setCreds] = useState<{ login: string; password: string; name: string; mobile: string | null } | null>(null);
  const { pending, run } = useAction();
  const changed = enabled !== info.enabled || sections.join() !== info.sections.join();

  return (
    <div className="flex flex-col gap-3">
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg">Access</h3>
          <Pill tone={info.enabled ? "ok" : "mute"}>{info.enabled ? "School can sign in" : "Switched off"}</Pill>
        </div>
        <p className="small muted mt-1">
          The school signs in at <b>/portal/login</b> (web or the app) and sees only its own records. Switching off stops every login of this school at once.
        </p>
        {info.manage ? (
          <>
            <label className="mt-3 flex items-center gap-2">
              <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
              <b>School portal on for {schoolName}</b>
            </label>
            <div className="mt-2 grid grid-cols-1 gap-1.5 min-[701px]:grid-cols-2">
              {ALL_PORTAL_SECTIONS.map((s) => (
                <label key={s} className="flex items-start gap-2 rounded-lg border border-line px-3 py-2">
                  <input type="checkbox" className="mt-1" checked={sections.includes(s)} onChange={(e) => setSections(e.target.checked ? ALL_PORTAL_SECTIONS.filter((x) => x === s || sections.includes(x)) : sections.filter((x) => x !== s))} />
                  <span>
                    <b>{PORTAL_SECTIONS[s].label}</b>
                    <span className="small muted block">{PORTAL_SECTIONS[s].hint}</span>
                  </span>
                </label>
              ))}
            </div>
            <button className="btn pri mt-3" disabled={!changed || pending} onClick={() => run(() => setPortalSettings(clientId, { enabled, sections }), { success: "Portal access saved." })}>
              Save access
            </button>
          </>
        ) : (
          <p className="small muted mt-2">Admin, Director or Sales Head give and change access.</p>
        )}
      </div>

      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg">Logins</h3>
          {info.manage ? (
            <button className="btn sm pri" onClick={() => setAdding(true)}>
              Add school login
            </button>
          ) : null}
        </div>
        {info.users.length ? (
          <ul className="mt-2 flex list-none flex-col gap-2 p-0">
            {info.users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-line px-3 py-2">
                <div className="min-w-0 flex-1">
                  <b>{u.name}</b> <Pill tone={u.active ? "ok" : "mute"}>{u.active ? "Active" : "Off"}</Pill>
                  {u.mustChangePassword ? <Pill tone="warn">New password not changed yet</Pill> : null}
                  <div className="small muted">
                    Login ID <b>{u.login}</b>
                    {u.mobile ? ` · ${u.mobile}` : ""} · last sign-in {at(u.lastLoginAt)}
                  </div>
                </div>
                {info.manage ? (
                  <>
                    <button
                      className="btn sm"
                      disabled={pending}
                      onClick={() => run(() => resetPortalPassword(u.id), { onDone: (d) => d && setCreds({ ...d, name: u.name, mobile: u.mobile }) })}
                    >
                      Reset password
                    </button>
                    <button className="btn sm" disabled={pending} onClick={() => run(() => setPortalUserActive(u.id, !u.active), { success: u.active ? "Login switched off." : "Login switched on." })}>
                      {u.active ? "Switch off" : "Switch on"}
                    </button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="small muted mt-2">No logins yet.</p>
        )}
      </div>

      <Requests requests={info.requests} />

      {adding ? <AddLogin clientId={clientId} contactName={contactName} mobile={mobile} onClose={() => setAdding(false)} onCreated={setCreds} /> : null}
      {creds ? <Credentials creds={creds} schoolName={schoolName} onClose={() => setCreds(null)} /> : null}
    </div>
  );
}

function AddLogin({ clientId, contactName, mobile, onClose, onCreated }: { clientId: string; contactName: string; mobile: string; onClose: () => void; onCreated: (c: { login: string; password: string; name: string; mobile: string | null }) => void }) {
  const [v, setV] = useState({ name: contactName, mobile });
  const { pending, run } = useAction();
  return (
    <Modal
      title="Add school login"
      sub="For the school's owner, principal or office. A password is made for them; they choose their own at the first sign-in."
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
              run(() => createSchoolLogin(clientId, v), {
                onDone: (d) => {
                  onClose();
                  if (d) onCreated({ ...d, name: v.name, mobile: v.mobile || null });
                },
              })
            }
          >
            Create login
          </button>
        </>
      }
    >
      <Field label="Name" htmlFor="pl-name">
        <input className="in" id="pl-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <Field label="Mobile (they can sign in with it too)" htmlFor="pl-mob">
        <input className="in" id="pl-mob" inputMode="tel" value={v.mobile} onChange={(e) => setV({ ...v, mobile: e.target.value })} />
      </Field>
    </Modal>
  );
}

/** Shown once after creating / resetting: the password isn't kept anywhere readable. */
function Credentials({ creds, schoolName, onClose }: { creds: { login: string; password: string; name: string; mobile: string | null }; schoolName: string; onClose: () => void }) {
  const toast = useToast();
  const url = `${typeof window === "undefined" ? "" : window.location.origin}/portal/login`;
  const text = `Dear ${creds.name},\n\nYour ${schoolName} login for the Wonder Learning school portal:\n${url}\nLogin ID: ${creds.login}\nPassword: ${creds.password}\n\nPlease choose your own password after signing in.\n\nWonder Learning`;
  return (
    <Modal
      title="Login details"
      sub="Share them with the school now: the password is shown only this once."
      onClose={onClose}
      footer={
        <button className="btn" onClick={onClose}>
          Done
        </button>
      }
    >
      <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <span className="muted">Address</span>
        <b className="break-all">{url}</b>
        <span className="muted">Login ID</span>
        <b>{creds.login}</b>
        <span className="muted">Password</span>
        <b className="font-mono text-[17px]">{creds.password}</b>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn pri" onClick={() => openWhatsApp(creds.mobile, text)}>
          Share on WhatsApp
        </button>
        <button
          className="btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              toast("Copied.");
            } catch {
              toast("Couldn't copy: select the text and copy it.", true);
            }
          }}
        >
          Copy
        </button>
      </div>
    </Modal>
  );
}

function Requests({ requests }: { requests: Info["requests"] }) {
  const [open, setOpen] = useState<Info["requests"][number] | null>(null);
  return (
    <div className="card">
      <h3 className="text-lg">Support requests from the school</h3>
      {requests.length ? (
        <ul className="mt-2 flex list-none flex-col gap-2 p-0">
          {requests.map((r) => (
            <li key={r.id} className="rounded-lg border border-line px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <b>
                  #{r.number} · {r.subject}
                </b>
                <Pill tone={r.status === "OPEN" ? "warn" : r.status === "ANSWERED" ? "info" : "ok"}>{SUPPORT_STATUS_LABEL[r.status]}</Pill>
                <button className="btn sm ml-auto" onClick={() => setOpen(r)}>
                  {r.status === "OPEN" ? "Answer" : "Open"}
                </button>
              </div>
              <div className="small muted">
                {r.category} · {at(r.createdAt)} · {r.by}
              </div>
              <p className="mt-1 whitespace-pre-wrap text-[14px]">{r.message}</p>
              {r.reply ? (
                <div className="note mt-1">
                  <b>{r.answeredBy ?? "Wonder Learning"}:</b> <span className="whitespace-pre-wrap">{r.reply}</span>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="small muted mt-2">No requests yet. The school raises them in its portal → Support.</p>
      )}
      {open ? <Answer r={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

function Answer({ r, onClose }: { r: Info["requests"][number]; onClose: () => void }) {
  const [reply, setReply] = useState(r.reply ?? "");
  const { pending, run } = useAction();
  const save = (status: "ANSWERED" | "CLOSED" | "OPEN", msg: string) => run(() => answerSupport(r.id, { reply: reply.trim() || null, status }), { success: msg, onDone: onClose });
  return (
    <Modal
      title={`#${r.number} · ${r.subject}`}
      sub={`${r.category} · ${r.by}`}
      onClose={onClose}
      footer={
        <>
          {r.status !== "OPEN" ? (
            <button className="btn" disabled={pending} onClick={() => save("OPEN", "Reopened.")}>
              Reopen
            </button>
          ) : null}
          <button className="btn" disabled={pending} onClick={() => save("CLOSED", "Closed.")}>
            Close
          </button>
          <button className="btn pri" disabled={pending || !reply.trim()} onClick={() => save("ANSWERED", "Answer sent to the school's portal.")}>
            Send answer
          </button>
        </>
      }
    >
      <p className="whitespace-pre-wrap">{r.message}</p>
      <Field label="Answer (the school sees it in its portal)" htmlFor="sr-reply">
        <textarea className="in" id="sr-reply" rows={5} value={reply} onChange={(e) => setReply(e.target.value)} />
      </Field>
    </Modal>
  );
}
