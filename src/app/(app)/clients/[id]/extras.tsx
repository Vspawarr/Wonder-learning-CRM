"use client";

// Client page: extra contacts (Principal, Accounts…) and documents.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, Modal, Options, useAction, useToast } from "@/components/client";
import { Icon } from "@/components/icons";
import { Pill } from "@/components/ui";
import { deleteClientFile, deleteContact, saveContact } from "@/app/actions";
import { CONTACT_ROLES } from "@/lib/constants";
import { fmtDate, istDate } from "@/lib/dates";
import type { ClientDetail } from "@/server/queries";
import { uploadClientFile } from "./dispatch";
import { MobileInput } from "@/components/mobile-input";

type K = ClientDetail["contacts"][number];

export function ContactsCard({ client }: { client: ClientDetail }) {
  const [editing, setEditing] = useState<K | "new" | null>(null);
  const { pending, run } = useAction();
  const tel = (m: string) => m.replace(/[^\d+]/g, "");
  return (
    <>
      <div className="flex flex-col">
        <div className="border-b border-line py-2">
          <b>{client.contactName}</b> <span className="small muted">· main contact{client.designation ? ` · ${client.designation}` : ""}</span>
          <div className="small muted">
            {client.mobile}
            {client.email ? ` · ${client.email}` : ""}
          </div>
        </div>
        {client.contacts.map((k) => (
          <div key={k.id} className="flex items-start justify-between gap-2 border-b border-line py-2 last:border-0">
            <div className="min-w-0">
              <b>{k.name}</b> <span className="small muted">· {k.role}</span> {k.forPayments ? <Pill tone="info">Payments</Pill> : null}
              <div className="small muted">{[k.mobile, k.email].filter(Boolean).join(" · ")}</div>
            </div>
            <div className="flex flex-wrap justify-end gap-1.5">
              {k.mobile ? (
                <a className="btn sm" href={`tel:${tel(k.mobile)}`} aria-label={`Call ${k.name}`}>
                  <Icon name="phone" size={14} />
                </a>
              ) : null}
              <button className="btn sm" onClick={() => setEditing(k)}>
                Edit
              </button>
              <button
                className="btn sm ghost"
                disabled={pending}
                onClick={() => confirm(`Remove ${k.name}?`) && run(() => deleteContact(k.id), { success: "Contact removed." })}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
      <button className="btn sm mt-2" onClick={() => setEditing("new")}>
        <Icon name="plus" size={14} /> Add contact
      </button>
      {editing ? <ContactModal clientId={client.id} contact={editing === "new" ? null : editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

function ContactModal({ clientId, contact, onClose }: { clientId: string; contact: K | null; onClose: () => void }) {
  const [v, setV] = useState({
    name: contact?.name ?? "",
    role: contact?.role ?? "",
    mobile: contact?.mobile ?? "",
    email: contact?.email ?? "",
    forPayments: contact?.forPayments ?? false,
  });
  const { pending, run } = useAction();
  return (
    <Modal
      title={contact ? "Edit contact" : "Add contact"}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn pri" disabled={pending} onClick={() => run(() => saveContact(clientId, contact?.id ?? null, v), { success: "Contact saved.", onDone: onClose })}>
            Save
          </button>
        </>
      }
    >
      <div className="fg2">
        <Field label="Name *" htmlFor="ct-name">
          <input className="in" id="ct-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        </Field>
        <Field label="Role *" htmlFor="ct-role">
          <select className="sel" id="ct-role" value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })}>
            <Options list={CONTACT_ROLES} blank="Choose…" />
          </select>
        </Field>
        <Field label="Mobile" htmlFor="ct-mob">
          <MobileInput id="ct-mob" value={v.mobile} onChange={(mobile) => setV({ ...v, mobile })} />
        </Field>
        <Field label="Email" htmlFor="ct-email">
          <input className="in" id="ct-email" type="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
        </Field>
      </div>
      <label className="flex items-start gap-2.5 rounded-lg border border-line p-3">
        <input type="checkbox" className="mt-1" checked={v.forPayments} onChange={(e) => setV({ ...v, forPayments: e.target.checked })} />
        <span>
          <b>Send payment reminders and receipts to this person</b>
          <span className="small muted block">For example the school&apos;s accounts person.</span>
        </span>
      </label>
    </Modal>
  );
}

export function DocumentsCard({ client }: { client: ClientDetail }) {
  const [adding, setAdding] = useState<string | null | false>(false);
  const { pending, run } = useAction();
  const d = client.docs;
  return (
    <>
      <SchoolLogoCard clientId={client.id} logo={client.logo} />
      {d.total ? (
        <div className="mb-3 rounded-xl border border-line bg-surf2 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <b>Mandatory documents</b>
            <span className={`pill ${d.pending ? "warn" : "ok"}`}>{d.pending ? `${d.done} of ${d.total} received · ${d.pending} pending` : `All ${d.total} received`}</span>
          </div>
          <div className="docbar mt-2" role="progressbar" aria-valuemin={0} aria-valuemax={d.total} aria-valuenow={d.done} aria-label="Documents received">
            <i style={{ width: `${(d.done / d.total) * 100}%` }} />
          </div>
          <ul className="mt-2 grid grid-cols-1 gap-1 min-[601px]:grid-cols-2">
            {d.items.map((i) => (
              <li key={i.name} className="flex items-center justify-between gap-2 rounded-lg bg-surf px-2.5 py-1.5">
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`docmark ${i.done ? "on" : ""}`} aria-hidden>
                    {i.done ? "✓" : ""}
                  </span>
                  <span className={`truncate ${i.done ? "" : "font-semibold"}`}>{i.name}</span>
                </span>
                {i.done ? (
                  <span className="small faint">Received</span>
                ) : (
                  <button className="btn sm" onClick={() => setAdding(i.name)}>
                    Upload
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {client.documents.length ? (
        <div className="flex flex-col">
          {client.documents.map((f) => (
            <div key={f.id} className="flex items-start justify-between gap-2 border-b border-line py-2 last:border-0">
              <div className="min-w-0">
                <a href={`/api/files/${f.id}`} target="_blank" rel="noreferrer" className="font-semibold">
                  {f.title}
                </a>
                <div className="small muted">
                  {f.category} · {fmtDate(istDate(f.uploadedAt))} · {f.by} · {Math.max(1, Math.round(f.size / 1024))} KB
                </div>
              </div>
              <button
                className="btn sm ghost"
                disabled={pending}
                onClick={() => confirm(`Delete ${f.title}?`) && run(() => deleteClientFile(f.id), { success: "Document deleted." })}
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="small muted">No documents yet. Keep the agreement, GST certificate and other papers here.</div>
      )}
      <button className="btn sm mt-2" onClick={() => setAdding(null)}>
        <Icon name="upload" size={14} /> Upload document
      </button>
      {adding !== false ? <UploadModal clientId={client.id} types={client.docTypes} category={adding ?? ""} onClose={() => setAdding(false)} /> : null}
    </>
  );
}

function UploadModal({ clientId, types, category, onClose }: { clientId: string; types: string[]; category: string; onClose: () => void }) {
  const [v, setV] = useState({ category, title: "" });
  const [file, setFile] = useState<File | null>(null);
  const { pending, run } = useAction();
  const router = useRouter();
  return (
    <Modal
      title="Upload document"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn pri"
            disabled={pending || !file}
            onClick={() =>
              run(() => uploadClientFile(clientId, file!, v), {
                success: "Document uploaded.",
                onDone: () => {
                  onClose();
                  router.refresh();
                },
              })
            }
          >
            {pending ? "Uploading…" : "Upload"}
          </button>
        </>
      }
    >
      <Field label="What is it? *" htmlFor="doc-cat">
        <select className="sel" id="doc-cat" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })}>
          <Options list={types} blank="Choose…" />
        </select>
      </Field>
      <Field label="Name (optional)" htmlFor="doc-title">
        <input className="in" id="doc-title" placeholder="e.g. Agreement 2026-27" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
      </Field>
      <Field label="File (PDF or photo, up to 4 MB) *" htmlFor="doc-file">
        <input className="in" id="doc-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </Field>
    </Modal>
  );
}

/**
 * The school's logo, uploaded once here (owner, 8 Dec) and used everywhere a school logo is needed: the PO template,
 * the school portal header and the ID card / book cover designers.
 */
function SchoolLogoCard({ clientId, logo }: { clientId: string; logo: ClientDetail["logo"] }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState(0);
  const send = async (method: "POST" | "DELETE", body?: FormData) => {
    setBusy(true);
    try {
      const r = (await (await fetch(`/api/clients/${clientId}/logo`, { method, body })).json()) as { ok: boolean; error?: string };
      if (!r.ok) return toast(r.error ?? "Something went wrong.", true);
      toast(method === "POST" ? "Logo saved. It is used on the PO template, school portal and designers." : "Logo removed.");
      setV((n) => n + 1);
      router.refresh();
    } catch {
      toast("The upload failed. Please try again.", true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surf2 p-3">
      <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-white">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/clients/${clientId}/logo?v=${v}-${logo.uploadedAt}`} alt="School logo" className="h-full w-full object-contain p-1" />
        ) : (
          <span className="small faint">No logo</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <b>School logo</b>
        <div className="small muted">
          {logo ? `${logo.fileName} · ` : ""}Used on the PO template, the school portal and the ID card / book cover designers. PNG or JPG, up to 2 MB.
        </div>
      </div>
      <label className={`btn sm ${busy ? "pointer-events-none opacity-50" : ""}`}>
        {logo ? "Replace" : "Upload logo"}
        <input
          type="file"
          accept="image/png,image/jpeg"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const fd = new FormData();
            fd.append("file", f);
            void send("POST", fd);
          }}
        />
      </label>
      {logo ? (
        <button className="btn sm" disabled={busy} onClick={() => confirm("Remove the school's logo?") && send("DELETE")}>
          Remove
        </button>
      ) : null}
    </div>
  );
}
