"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Field, Modal, Options, useAction, useToast } from "@/components/client";
import { DateInput } from "@/components/date-input";
import { Icon } from "@/components/icons";
import { Pill } from "@/components/ui";
import { useApp } from "@/components/app-context";
import {
  createQuotation,
  deleteQuotation,
  emailQuotation,
  markQuotationSent,
  quotationDefaults,
  quotationForEdit,
  reviseQuotation,
  updateQuotation,
  poTemplateKits,
  poTemplateSetup,
  savePoTemplate,
  receivePo,
} from "@/app/actions";
import { fmtDate, istDate, todayIST } from "@/lib/dates";
import { inrExact } from "@/lib/format";
import { poPaymentCheck } from "@/lib/po-check";
import { customDelta, customLabel, isCustomised, linePricing, optionalItems, type KitAdd, type KitCustom } from "@/lib/kit-custom";
import { isSupportService } from "@/lib/kits";
import type { ProductOption, QuoteSummary } from "@/server/queries";
import type { QuoteParent } from "@/server/quotation/service";
import { WHATSAPP_DONE, useWhatsAppPdf } from "@/components/whatsapp-share";

type Q = QuoteSummary;
/** What the panel needs to know about the deal or client it quotes for. */
export type QuoteTarget = {
  parent: QuoteParent;
  schoolName: string;
  closed: boolean;
  /** Opportunity stage, when quoting on a deal (sending can move it to Proposal Sent). */
  stage: string | null;
  email: string | null;
  mobile: string | null;
  quotations: Q[];
};
type Line = {
  productId: string | null;
  description: string;
  mrp: string;
  /** Per kit before transport. */
  price: string;
  /** Hidden transport per kit for the school's location; added into the price, never printed. */
  transport: string;
  kit: KitCustom | null;
  /** R73: number of kits (students); blank = not given. */
  qty: string;
};
type Draft = {
  date: string;
  validityDays: string;
  toLine: string;
  schoolName: string;
  address: string;
  items: Line[];
  /** R68: ids of the support services ticked for this school. */
  services: string[];
};

const VIA: Record<string, string> = {
  download: "download",
  whatsapp: "WhatsApp",
  email: "email",
};

export function QuotationsPanel({
  target: opp,
  products,
  emailReady,
  me,
  heading = true,
}: {
  target: QuoteTarget;
  heading?: boolean;
  products: ProductOption[];
  emailReady: boolean;
  me: { name: string };
}) {
  const [editing, setEditing] = useState<{
    id: string | null;
    draft: Draft;
    sent?: boolean;
  } | null>(null);
  const [sending, setSending] = useState<Q | null>(null);
  const [poFor, setPoFor] = useState<Q | null>(null);
  const [converting, setConverting] = useState<Q | null>(null);
  const { pending, run } = useAction();
  const today = todayIST();
  const { features } = useApp();

  const startNew = () =>
    run(() => quotationDefaults(opp.parent), {
      onDone: (d) =>
        d &&
        setEditing({
          id: null,
          draft: {
            date: d.date,
            validityDays: String(d.validityDays),
            toLine: d.toLine,
            schoolName: d.schoolName,
            address: d.address,
            items: d.items,
            services: d.services,
          },
        }),
    });

  const editDraft = (q: Q) =>
    run(() => quotationForEdit(q.id), {
      onDone: (d) => d && setEditing({ id: q.id, draft: d, sent: q.status === "SENT" }),
    });

  return (
    <div className="mb-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {heading ? <h3>Quotations</h3> : <span />}
        {!opp.closed ? (
          <button className="btn sm pri" disabled={pending} onClick={startNew}>
            <Icon name="plus" size={14} /> Create quotation
          </button>
        ) : null}
      </div>
      {opp.quotations.length ? (
        <div className="mt-2 flex flex-col gap-2">
          {opp.quotations.map((q) => (
            <div key={q.id} className="rounded-lg border border-line px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <b>{q.number}</b> <Pill tone={q.status === "SENT" ? "ok" : "mute"}>{q.status === "SENT" ? "Sent" : "Draft"}</Pill>{" "}
                  {features.quoteExpiry && q.expired && !q.schoolPo ? <Pill tone="bad">Expired</Pill> : null}
                  {q.schoolPo ? <Pill tone="info">PO received</Pill> : null}
                  <div className="small muted">
                    Created {q.createdAt} · {q.lines} product
                    {q.lines === 1 ? "" : "s"} · {q.preparedBy}
                    {features.quoteExpiry ? ` · valid till ${q.validUntil.split("-").reverse().join("/")}` : ""}
                    {q.sentAt ? ` · sent ${fmtDate(istDate(q.sentAt), today)} by ${VIA[q.sentVia ?? ""] ?? q.sentVia}` : ""}
                  </div>
                  {/* Owner, 8 Dec: the quoted value on the card. */}
                  <div className="small">
                    Quoted:{" "}
                    {q.itemNames.map((n, i) => (
                      <span key={i}>
                        {i ? " · " : ""}
                        {n} <b>{inrExact(q.itemPrices[i])}</b>/kit
                      </span>
                    ))}
                    {q.quoteValue ? (
                      <>
                        {" · "}Quote value <b>{inrExact(q.quoteValue)}</b> ({q.itemQty.reduce((t: number, n) => t + (n ?? 0), 0)} kits)
                      </>
                    ) : null}
                    {q.poValue ? (
                      <>
                        {" · "}PO value <b>{inrExact(q.poValue)}</b>
                      </>
                    ) : null}
                  </div>
                  {q.schoolPo ? (
                    <div className="small">
                      School&apos;s PO <b>{q.schoolPo.number}</b>
                      {q.schoolPo.date ? ` dated ${q.schoolPo.date.split("-").reverse().join("/")}` : ""}
                      {q.schoolPo.fileName ? (
                        <>
                          {" · "}
                          <a href={`/api/quotations/${q.id}/received-po`} target="_blank" rel="noreferrer">
                            View PO
                          </a>
                        </>
                      ) : (
                        <span className="text-sun"> · file not uploaded</span>
                      )}
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <a className="btn sm" href={`/api/quotations/${q.id}/pdf`} target="_blank" rel="noreferrer">
                    View PDF
                  </a>
                  {q.status === "DRAFT" ? (
                    <>
                      <button className="btn sm" onClick={() => editDraft(q)}>
                        Edit
                      </button>
                      <button
                        className="btn sm ghost"
                        disabled={pending}
                        onClick={() =>
                          confirm(`Delete draft ${q.number}?`) &&
                          run(() => deleteQuotation(q.id), {
                            success: "Draft deleted.",
                          })
                        }
                      >
                        Delete
                      </button>
                      <button className="btn sm pri" onClick={() => setSending(q)}>
                        Send quotation
                      </button>
                    </>
                  ) : (
                    <>
                      {!q.ordered ? (
                        <button className="btn sm" disabled={pending} onClick={() => editDraft(q)}>
                          Edit
                        </button>
                      ) : null}
                      <button className="btn sm" onClick={() => setSending(q)}>
                        Send again
                      </button>
                      <button className={`btn sm ${q.schoolPo ? "" : "pri"}`} onClick={() => setConverting(q)}>
                        {q.schoolPo ? "PO" : "Convert to PO"}
                      </button>
                      {!opp.closed ? (
                        <button
                          className="btn sm"
                          disabled={pending}
                          onClick={() =>
                            run(() => reviseQuotation(q.id), {
                              success: "New draft created from this quotation.",
                            })
                          }
                        >
                          Revise
                        </button>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="small muted mt-1">No quotations yet.</div>
      )}

      {editing ? (
        <QuotationEditor parent={opp.parent} id={editing.id} sent={!!editing.sent} initial={editing.draft} products={products} me={me} onClose={() => setEditing(null)} />
      ) : null}
      {poFor ? <PoTemplateModal q={poFor} target={opp} me={me} onClose={() => setPoFor(null)} /> : null}
      {converting ? (
        <ConvertToPoModal
          q={converting}
          onTemplate={() => {
            setPoFor(converting);
            setConverting(null);
          }}
          onClose={() => setConverting(null)}
        />
      ) : null}
      {sending ? <SendQuotation q={sending} opp={opp} emailReady={emailReady} me={me} onClose={() => setSending(null)} /> : null}
    </div>
  );
}

function QuotationEditor({
  parent,
  id,
  sent = false,
  initial,
  products,
  me,
  onClose,
}: {
  parent: QuoteParent;
  id: string | null;
  /** Editing a quotation that was already sent (R46): same number; send it again afterwards. */
  sent?: boolean;
  initial: Draft;
  products: ProductOption[];
  me: { name: string };
  onClose: () => void;
}) {
  const [d, setD] = useState<Draft>({ ...initial, services: initial.services ?? [] });
  const [add, setAdd] = useState("");
  const { pending, run } = useAction();
  const setItem = (i: number, patch: Partial<Line>) =>
    setD({
      ...d,
      items: d.items.map((x, j) => (j === i ? { ...x, ...patch } : x)),
    });
  const services = products.filter((p) => p.active && isSupportService(p));
  const addable = products.filter((p) => p.active && !isSupportService(p));
  const byId = new Map(products.map((p) => [p.id, p]));
  // Add-on products that can go into a kit: priced products that aren't kits or services.
  const extras = addable.filter((p) => !p.contents && p.price != null);
  const [openKit, setOpenKit] = useState<number | null>(null);
  const pricing = (it: Line) => {
    const p = it.productId ? byId.get(it.productId) : undefined;
    return p ? linePricing(p, it.kit) : null;
  };

  /** R68: ticking add-ons moves the MRP (fixed) and the selling price by the items' prices (a changed price keeps its difference). */
  const changeKit = (i: number, next: KitCustom) => {
    const it = d.items[i];
    const p = it.productId ? byId.get(it.productId) : undefined;
    if (!p) return;
    // Ticking / unticking add-ons moves the price and MRP by exactly their prices (R71).
    const before = customDelta(p.contents ?? [], it.kit);
    const now = customDelta(p.contents ?? [], next);
    const move = (v: string, k: "sp" | "mrp") =>
      v.trim() === "" || !Number.isFinite(Number(v)) ? v : String(Math.round((Number(v) - before[k] + now[k]) * 100) / 100);
    const after = linePricing(p, next);
    setItem(i, {
      kit: isCustomised(next) ? next : null,
      price: move(it.price, "sp"),
      mrp: after.mrp == null ? move(it.mrp, "mrp") : String(after.mrp),
      // Keep the line text in step unless someone has rewritten it.
      description: it.description === customLabel(p.name, it.kit) ? customLabel(p.name, next) : it.description,
    });
  };

  const save = () =>
    run(() => (id ? updateQuotation(id, d) : createQuotation(parent, d)) as Promise<{ ok: true } | { ok: false; error: string }>, {
      success: id ? (sent ? "Quotation updated. Send it again so the school has the latest." : "Quotation saved.") : "Quotation created as a draft. Use “Send quotation” when ready.",
      onDone: onClose,
    });

  return (
    <Modal
      title={id ? "Edit quotation" : "Create quotation"}
      sub={`${sent ? "This quotation was already sent: it keeps its number; after saving, send it again so the school has the latest. " : ""}Prepared by ${me.name}. MRP is fixed (Settings → Products); the selling price can be changed but not below the rock-bottom price, which the school never sees. Transport is added into the price and never printed.`}
      wide
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn pri" disabled={pending} onClick={save}>
            {pending ? "Saving…" : id ? (sent ? "Save changes" : "Save draft") : "Create draft"}
          </button>
        </>
      }
    >
      <div className="fg2">
        <Field label="To" htmlFor="q-to">
          <input className="in" id="q-to" value={d.toLine} onChange={(e) => setD({ ...d, toLine: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" htmlFor="q-date">
            <DateInput id="q-date" value={d.date} onChange={(date) => setD({ ...d, date })} />
          </Field>
          <Field label="Validity (days)" htmlFor="q-valid">
            <input
              className="in"
              id="q-valid"
              type="number"
              min={1}
              value={d.validityDays}
              onChange={(e) => setD({ ...d, validityDays: e.target.value })}
            />
          </Field>
        </div>
        <Field label="School name" htmlFor="q-school">
          <input className="in" id="q-school" value={d.schoolName} onChange={(e) => setD({ ...d, schoolName: e.target.value })} />
        </Field>
        <Field label="Address" htmlFor="q-addr">
          <input className="in" id="q-addr" value={d.address} onChange={(e) => setD({ ...d, address: e.target.value })} />
        </Field>
      </div>

      <h3 className="mt-2">Products</h3>
      <div className="mt-2 flex flex-col gap-2">
        <div className="small hidden grid-cols-[28px_minmax(0,1fr)_110px_110px_84px_70px] gap-2 px-1 font-semibold text-ink3 min-[701px]:grid">
          <span>No.</span>
          <span>Description</span>
          <span>MRP (₹, fixed)</span>
          <span>Selling price (₹)</span>
          <span>No. of kits</span>
          <span />
        </div>
        {d.items.map((it, i) => (
          <div
            key={i}
            className="grid grid-cols-2 gap-2 rounded-lg border border-line p-2 min-[701px]:grid-cols-[28px_minmax(0,1fr)_110px_110px_84px_70px] min-[701px]:items-center min-[701px]:border-0 min-[701px]:p-0 min-[701px]:px-1"
          >
            <span className="small faint col-span-2 min-[701px]:col-span-1">{i + 1}</span>
            <input
              className="in col-span-2 min-[701px]:col-span-1"
              aria-label={`Description, line ${i + 1}`}
              value={it.description}
              onChange={(e) => setItem(i, { description: e.target.value })}
            />
            {pricing(it)?.mrp != null ? (
              <div className="in flex items-center justify-end bg-surf2 text-ink2" aria-label={`MRP, line ${i + 1}`} title="MRP is set in Settings → Products">
                {it.mrp}
              </div>
            ) : (
              <input
                className="in text-right"
                aria-label={`MRP, line ${i + 1}`}
                inputMode="decimal"
                placeholder="MRP"
                value={it.mrp}
                onChange={(e) => setItem(i, { mrp: e.target.value })}
              />
            )}
            <input
              className={`in text-right ${belowFloor(it, pricing(it)?.floor) || aboveMrp(it) ? "border-coral" : ""}`}
              aria-label={`Selling price, line ${i + 1}`}
              inputMode="decimal"
              placeholder="Price"
              value={it.price}
              onChange={(e) => setItem(i, { price: e.target.value })}
            />
            <input
              className="in text-right"
              aria-label={`No. of kits, line ${i + 1}`}
              inputMode="numeric"
              placeholder="Kits"
              value={it.qty}
              onChange={(e) => setItem(i, { qty: e.target.value.replace(/[^0-9]/g, "") })}
            />
            <button
              className="btn ghost sm justify-center"
              aria-label={`Remove line ${i + 1}`}
              onClick={() => setD({ ...d, items: d.items.filter((_, j) => j !== i) })}
            >
              Remove
            </button>
            <LineExtras
              n={i + 1}
              line={it}
              floor={pricing(it)?.floor ?? null}
              product={it.productId ? byId.get(it.productId) : undefined}
              extras={extras}
              open={openKit === i}
              onToggle={() => setOpenKit(openKit === i ? null : i)}
              onTransport={(transport) => setItem(i, { transport })}
              onKit={(next) => changeKit(i, next)}
            />
          </div>
        ))}
        {!d.items.length ? <div className="small muted">No products yet. Add one below.</div> : null}
      </div>
      <QuoteTotal items={d.items} />
      <div className="mt-3 flex gap-2">
        <select className="sel" aria-label="Add a product" value={add} onChange={(e) => setAdd(e.target.value)}>
          <Options list={addable.map((p) => [p.id, p.name] as const)} blank="Choose a product to add…" />
        </select>
        <button
          className="btn"
          disabled={!add}
          onClick={() => {
            const p = products.find((x) => x.id === add)!;
            const start = linePricing(p, null);
            setD({
              ...d,
              // Prefill from the price list (Settings → Products); both stay editable.
              items: [
                ...d.items,
                { productId: p.id, description: p.name, mrp: start.mrp == null ? "" : String(start.mrp), price: start.sp == null ? "" : String(start.sp), transport: "", kit: null, qty: "" },
              ],
            });
            setAdd("");
          }}
        >
          Add
        </button>
      </div>
      <p className="small muted mt-2">
        Products come from Settings → Products. The description can be edited for this quotation. Add transport on the line(s) you choose: the
        school only sees the total price.
      </p>

      {services.length ? (
        <>
          <h3 className="mt-4">Support services</h3>
          <p className="small muted">Same for every class. Tick what this school gets (depends on how much it orders). They print with their MRP and price &quot;Nil&quot;.</p>
          <div className="mt-2 grid grid-cols-1 gap-x-6 min-[701px]:grid-cols-2">
            {services.map((sv) => {
              const on = d.services.includes(sv.id);
              return (
                <label key={sv.id} className="flex min-h-[38px] items-center gap-2 border-b border-line py-1">
                  <input
                    type="checkbox"
                    className="h-[18px] w-[18px] shrink-0"
                    checked={on}
                    onChange={(e) => setD({ ...d, services: e.target.checked ? [...d.services, sv.id] : d.services.filter((x) => x !== sv.id) })}
                  />
                  <span className="min-w-0 flex-1">{sv.name}</span>
                  <span className="small muted whitespace-nowrap">{sv.mrp ? `MRP ${rs(sv.mrp)} · Nil` : "Nil"}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2">
            <button className="btn sm" onClick={() => setD({ ...d, services: services.map((x) => x.id) })}>
              Tick all
            </button>
            <button className="btn sm ghost" onClick={() => setD({ ...d, services: [] })}>
              Clear
            </button>
          </div>
        </>
      ) : null}
    </Modal>
  );
}

const rs = (n: number) => `₹${(Math.round(n * 100) / 100).toLocaleString("en-IN")}`;
/** R73: the quotation's total as the school will see it: kits × (price + transport), or the prices added. */
function QuoteTotal({ items }: { items: Line[] }) {
  if (!items.length) return null;
  const each = items.map((it) => Number(it.price || 0) + Number(it.transport || 0));
  const qty = items.map((it) => Number(it.qty || 0));
  const all = qty.every((n) => n > 0);
  const some = qty.some((n) => n > 0);
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surf2 px-3 py-2">
      <span className="small muted">
        {all ? "Total quote value (kits × price)" : some ? "Enter the number of kits on every line to get the total quote value" : "Total of the prices per kit (enter No. of kits for the order value)"}
      </span>
      <b>
        {all
          ? `${qty.reduce((a, b) => a + b, 0)} kits · ${rs(each.reduce((t, p, i) => t + p * qty[i], 0))}`
          : some
            ? ""
            : rs(each.reduce((a, b) => a + b, 0))}
      </b>
    </div>
  );
}

/** R71: the price the school sees (with the hidden transport) may not be more than the MRP. */
const aboveMrp = (it: Line) => {
  const shown = Number(it.price) + Number(it.transport || 0);
  if (it.price.trim() === "" || !(Number(it.mrp) > 0) || !Number.isFinite(shown)) return false;
  const added = it.kit?.added ?? [];
  const kitMrp = Number(it.mrp) - added.reduce((t, a) => t + a.mrp, 0);
  const kitPrice = shown - added.reduce((t, a) => t + a.sp, 0);
  return shown > Number(it.mrp) + 0.005 || (added.length > 0 && kitMrp > 0 && kitPrice > kitMrp + 0.005);
};
const belowFloor = (it: Line, floor: number | null | undefined) =>
  floor != null && it.price.trim() !== "" && Number.isFinite(Number(it.price)) && Number(it.price) < floor - 0.005;

/** Under each quotation line: the hidden transport, and for kits, taking items out / adding optional items. */
function LineExtras({
  n,
  line,
  floor,
  product,
  extras,
  open,
  onToggle,
  onTransport,
  onKit,
}: {
  n: number;
  line: Line;
  /** R68: rock-bottom price for this line (staff only). */
  floor: number | null;
  product: ProductOption | undefined;
  extras: ProductOption[];
  open: boolean;
  onToggle: () => void;
  onTransport: (v: string) => void;
  onKit: (next: KitCustom) => void;
}) {
  const [pick, setPick] = useState("");
  const kit = line.kit ?? { removed: [], added: [] };
  const sections = product?.contents ?? null;
  const price = Number(line.price);
  const transport = Number(line.transport || 0);
  const shown = line.price.trim() !== "" && Number.isFinite(price) && Number.isFinite(transport) ? price + transport : null;
  const changes = kit.added.length ? `${kit.added.length} add-on${kit.added.length === 1 ? "" : "s"}` : "";
  const groups = [...new Set(extras.map((p) => p.category ?? "Other"))];
  const optional = new Map(optionalItems(sections ?? []).map((a) => [a.name, a]));
  const ticked = new Set(kit.added.filter((a) => a.fromKit).map((a) => a.name));
  const others = kit.added.filter((a) => !a.fromKit);
  const toggleOptional = (a: KitAdd, on: boolean) =>
    onKit({ removed: [], added: on ? [...kit.added, a] : kit.added.filter((x) => !(x.fromKit && x.name === a.name)) });
  const low = belowFloor(line, floor);

  return (
    <div className="col-span-2 flex flex-col gap-2 min-[701px]:col-span-6 min-[701px]:mb-1 min-[701px]:pl-[36px]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <label className="small flex items-center gap-2 text-ink3" htmlFor={`q-tr-${n}`}>
          Transport / kit (hidden)
          <input
            className="in w-24 text-right"
            id={`q-tr-${n}`}
            inputMode="decimal"
            placeholder="₹0"
            value={line.transport}
            onChange={(e) => onTransport(e.target.value)}
          />
        </label>
        {shown != null && transport > 0 ? <span className="small muted">School sees {rs(shown)} per kit</span> : null}
        {aboveMrp(line) ? <span className="small font-semibold text-coral">Price is more than the MRP</span> : null}
        {floor != null ? (
          <span className={`small ${low ? "font-semibold text-coral" : "muted"}`} title="Staff only: never printed or shown to the school">
            Rock bottom {rs(floor)}
            {low ? " · selling price is below it" : ""}
          </span>
        ) : null}
        {sections ? (
          <button className="btn sm" aria-expanded={open} onClick={onToggle}>
            <Icon name="box" size={14} /> Kit items & add-ons{changes ? ` · ${changes}` : ""}
          </button>
        ) : null}
      </div>
      {sections && open ? (
        <div className="rounded-lg border border-line bg-surf2 p-3">
          <p className="small muted">Compulsory items are always in the kit. Tick the optional add-ons this school wants; MRP and selling price go up by their prices.</p>
          <div className="mt-2 grid grid-cols-1 gap-x-6 min-[701px]:grid-cols-2">
            {sections.map((g, gi) => (
              <div key={gi} className="mt-1">
                <div className="small font-semibold">{g.title.split(" | ")[0]}</div>
                {g.items.map((item, ii) => {
                  const p = g.prices?.[ii];
                  const opt = optional.get(item);
                  const on = opt ? ticked.has(item) : true;
                  return (
                    <label key={ii} className="flex min-h-[34px] items-center gap-2 border-b border-line py-1 last:border-0">
                      <input
                        type="checkbox"
                        className="h-[18px] w-[18px] shrink-0"
                        checked={on}
                        disabled={!opt}
                        onChange={(e) => opt && toggleOptional(opt, e.target.checked)}
                      />
                      <span className={`min-w-0 flex-1 ${on ? "" : "text-ink3"}`}>
                        {item} <span className="small text-ink3">({opt ? "optional" : "compulsory"})</span>
                      </span>
                      <span className="small muted whitespace-nowrap">{p ? rs(p.sp) : "no price"}</span>
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 small font-semibold">Other add-on products</div>
          {others.length ? (
            others.map((a, ai) => (
              <div key={ai} className="flex min-h-[34px] items-center gap-2 border-b border-line py-1 last:border-0">
                <span className="min-w-0 flex-1">{a.name}</span>
                <span className="small muted whitespace-nowrap">{rs(a.sp)}</span>
                <button className="btn ghost sm px-1" aria-label={`Take ${a.name} out`} onClick={() => onKit({ removed: [], added: kit.added.filter((x) => x !== a) })}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            ))
          ) : (
            <div className="small faint">None.</div>
          )}
          <div className="mt-2 flex gap-2">
            <select className="sel" aria-label={`Optional item for line ${n}`} value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">Choose an add-on product…</option>
              {groups.map((g) => (
                <optgroup key={g} label={g}>
                  {extras
                    .filter((p) => (p.category ?? "Other") === g)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {rs(p.price!)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            <button
              className="btn"
              disabled={!pick}
              onClick={() => {
                const p = extras.find((x) => x.id === pick)!;
                onKit({ removed: [], added: [...kit.added, { productId: p.id, name: p.name, sp: p.price!, mrp: p.mrp ?? 0, rb: p.floor }] });
                setPick("");
              }}
            >
              Add
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SendQuotation({
  q,
  opp,
  emailReady,
  me,
  onClose,
}: {
  q: Q;
  opp: QuoteTarget;
  emailReady: boolean;
  me: { name: string };
  onClose: () => void;
}) {
  const toast = useToast();
  const { pending, run } = useAction();
  const [to, setTo] = useState(opp.email ?? "");
  const [cc, setCc] = useState("");
  const [message, setMessage] = useState(
    `Dear Sir/Madam,\n\nPlease find attached our quotation ${q.number} for ${opp.schoolName}.\n\nWe look forward to working with you.\n\nRegards,\n${me.name}\nWonder Learning India Pvt. Ltd.`,
  );
  const mobile = (opp.mobile ?? "").replace(/\D/g, "").replace(/^(\d{10})$/, "91$1");
  const wa = useWhatsAppPdf(`/api/quotations/${q.id}/pdf`, `Quotation ${q.number}`);

  const whatsapp = () => {
    const link = `${window.location.origin}/q/${q.shareToken}`;
    const text = `Dear Sir/Madam,\nPlease find our quotation ${q.number} for ${opp.schoolName} (PDF attached; also here: ${link})\n\nRegards,\n${me.name}\nWonder Learning`;
    // Inside the tap, so the browser allows it: the PDF and the message go together (R43).
    const how = wa.send(mobile, text);
    toast(WHATSAPP_DONE[how]);
    run(() => markQuotationSent(q.id, "whatsapp"), {
      success: `${q.number} marked as sent on WhatsApp.`,
      onDone: onClose,
    });
  };

  const download = () => {
    const a = document.createElement("a");
    a.href = `/api/quotations/${q.id}/pdf?download=1`;
    a.click();
    run(() => markQuotationSent(q.id, "download"), {
      success: `${q.number} downloaded and marked as sent.`,
      onDone: onClose,
    });
  };

  return (
    <Modal
      title={`Send ${q.number}`}
      sub={`${opp.schoolName}${opp.stage === "INTERESTED" || opp.stage === "DEMO_SCHEDULED" ? " · sending moves this deal to Proposal Sent" : ""}`}
      wide
      onClose={onClose}
      footer={
        <button className="btn" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="grid grid-cols-1 gap-2 min-[701px]:grid-cols-3">
        <a className="btn justify-center" href={`/api/quotations/${q.id}/pdf`} target="_blank" rel="noreferrer">
          Preview PDF
        </a>
        <button className="btn justify-center" disabled={pending} onClick={download}>
          <Icon name="download" size={16} /> Download PDF
        </button>
        <button className="btn justify-center" disabled={pending || !mobile || !wa.ready} onClick={whatsapp} title={mobile ? "" : "No mobile number on record"}>
          <Icon name="chat" size={16} /> {wa.ready ? "Share on WhatsApp" : "Preparing PDF…"}
        </button>
      </div>
      <p className="small muted mt-2">
        WhatsApp sends the quotation PDF with a message and a private link to {opp.mobile ?? "the school"}. On a computer, WhatsApp Web opens with the message and the PDF is saved for you to attach (📎).
      </p>

      <h3 className="mt-4">Email from the CRM</h3>
      {emailReady ? (
        <>
          <div className="fg2 mt-2">
            <Field label="To *" htmlFor="qe-to">
              <input className="in" id="qe-to" type="email" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
            <Field label="CC" htmlFor="qe-cc">
              <input className="in" id="qe-cc" placeholder="Optional, separate with commas" value={cc} onChange={(e) => setCc(e.target.value)} />
            </Field>
          </div>
          <Field label="Message" htmlFor="qe-msg">
            <textarea className="ta min-h-[150px]" id="qe-msg" value={message} onChange={(e) => setMessage(e.target.value)} />
          </Field>
          <button
            className="btn pri"
            disabled={pending}
            onClick={() =>
              run(() => emailQuotation(q.id, { to, cc, message }), {
                success: `${q.number} emailed to ${to}.`,
                onDone: () => {
                  toast("Email sent with the PDF attached.");
                  onClose();
                },
              })
            }
          >
            {pending ? "Sending…" : "Send email with PDF"}
          </button>
        </>
      ) : (
        <div className="note mt-2">
          Email sending isn&apos;t switched on yet. Once your admin connects an email account (see DEPLOY.md), you&apos;ll be able to send the
          quotation from here. Until then, use Download or WhatsApp above.
        </div>
      )}
    </Modal>
  );
}

/** R50: "Convert to PO" on a sent quotation: send our PO template, or record the PO the school sent. */
export function ConvertToPoModal({ q, onTemplate, onClose }: { q: Q; onTemplate: () => void; onClose: () => void }) {
  const [upload, setUpload] = useState(!!q.schoolPo);
  if (upload) return <ReceivedPoModal q={q} onBack={q.schoolPo ? undefined : () => setUpload(false)} onClose={onClose} />;
  return (
    <Modal
      title={`Convert to PO · ${q.number}`}
      sub="Send the school our PO template to sign and stamp, or upload the PO they sent. A sales order can be made once the PO is received."
      onClose={onClose}
      footer={
        <button className="btn" onClick={onClose}>
          Cancel
        </button>
      }
    >
      <div className="flex flex-col gap-2">
        <button className="btn justify-start" onClick={onTemplate}>
          <Icon name="doc" size={16} /> Send PO template
        </button>
        <button className="btn pri justify-start" onClick={() => setUpload(true)}>
          <Icon name="upload" size={16} /> Upload received PO
        </button>
      </div>
    </Modal>
  );
}

/** Uploads the received PO file for a quotation. */
async function uploadReceivedPo(quotationId: string, file: File): Promise<{ ok: true } | { ok: false; error: string }> {
  const body = new FormData();
  body.append("file", file);
  try {
    const r = await fetch(`/api/quotations/${quotationId}/received-po`, { method: "POST", body });
    return (await r.json()) as { ok: true } | { ok: false; error: string };
  } catch {
    return { ok: false, error: "The upload failed. Check your internet connection and try again." };
  }
}

/** R50: the school's PO received against a quotation: number, date and the signed file. */
export function ReceivedPoModal({ q, onBack, onClose }: { q: Q; onBack?: () => void; onClose: () => void }) {
  const [v, setV] = useState({ poNumber: q.schoolPo?.number ?? "", poDate: q.schoolPo?.date ?? "" });
  const [file, setFile] = useState<File | null>(null);
  const { pending, run } = useAction();
  const router = useRouter();
  return (
    <Modal
      title={`Received PO · ${q.number}`}
      sub="The school's purchase order against this quotation. Once saved, the quotation can be made into a sales order."
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onBack ?? onClose}>
            {onBack ? "Back" : "Cancel"}
          </button>
          <button
            className="btn pri"
            disabled={pending}
            onClick={() =>
              run(
                async () => {
                  const r = await receivePo(q.id, v);
                  if (!r.ok || !file) return r;
                  return uploadReceivedPo(q.id, file);
                },
                {
                  success: file ? "PO saved and file uploaded." : "PO saved.",
                  onDone: () => {
                    onClose();
                    router.refresh();
                  },
                },
              )
            }
          >
            {pending ? "Saving…" : "Save PO"}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-3 min-[501px]:grid-cols-2">
        <Field label="School's PO number *" htmlFor="rpo-no">
          <input className="in" id="rpo-no" value={v.poNumber} onChange={(e) => setV({ ...v, poNumber: e.target.value })} />
        </Field>
        <Field label="PO date" htmlFor="rpo-date">
          <DateInput id="rpo-date" value={v.poDate} onChange={(poDate) => setV({ ...v, poDate })} />
        </Field>
      </div>
      <Field label={q.schoolPo?.fileName ? `Replace signed PO (now: ${q.schoolPo.fileName})` : "Signed PO (PDF or photo, up to 4 MB)"} htmlFor="rpo-file">
        <input className="in" id="rpo-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </Field>
      {q.schoolPo?.fileName ? (
        <a className="small" href={`/api/quotations/${q.id}/received-po`} target="_blank" rel="noreferrer">
          View the uploaded PO
        </a>
      ) : null}
    </Modal>
  );
}

/** R51: the school's own logo (if they sent one), printed top left on its PO template. Kept for the school. */
function SchoolLogoField({ quotationId, version, onChange }: { quotationId: string; version: number; onChange: () => void }) {
  const [has, setHas] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const src = `/api/quotations/${quotationId}/school-logo?v=${version}`;
  const send = async (init: RequestInit, done: string) => {
    setBusy(true);
    try {
      const r = (await (await fetch(`/api/quotations/${quotationId}/school-logo`, init)).json()) as { ok: boolean; error?: string };
      toast(r.ok ? done : (r.error ?? "That didn't work. Please try again."), !r.ok);
      if (r.ok) {
        setHas(null);
        onChange();
      }
    } catch {
      toast("The upload failed. Check your internet connection and try again.", true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <h3>School logo</h3>
      <p className="small muted">If the school sent its logo, upload it (PNG or JPG, up to 2 MB); it prints at the top of their PO template and is kept for the school.</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- a private, signed-in image */}
        <img
          key={src}
          src={src}
          alt="School logo"
          className={has ? "h-14 max-w-[160px] rounded border border-line bg-white object-contain p-1" : "hidden"}
          onLoad={() => setHas(true)}
          onError={() => setHas(false)}
        />
        <label className={`btn sm ${busy ? "pointer-events-none opacity-45" : ""}`}>
          <Icon name="upload" size={14} /> {has ? "Replace logo" : "Upload logo"}
          <input
            className="sr-only"
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const body = new FormData();
              body.append("file", f);
              send({ method: "POST", body }, "Logo saved. It is on the PO template now.");
            }}
          />
        </label>
        {has ? (
          <button className="btn sm ghost" disabled={busy} onClick={() => confirm("Remove the school's logo?") && send({ method: "DELETE" }, "Logo removed.")}>
            Remove
          </button>
        ) : has === false ? (
          <span className="small faint">No logo yet</span>
        ) : null}
      </div>
    </>
  );
}

/** The PO template in Wonder Learning's PO format, pre-filled from the quotation for the school to sign and stamp. */
export function PoTemplateModal({ q, target, me, onClose }: { q: Q; target: QuoteTarget; me: { name: string }; onClose: () => void }) {
  const router = useRouter();
  const d0 = q.poDetails;
  const [setup, setSetup] = useState<{ customise: string[]; shippingTerms: string } | null>(null);
  const [v, setV] = useState(() => ({
    // R73: the PO template starts from the quotation's number of kits.
    kits: q.itemNames.map((_, i) => (d0?.kits?.[i] ? String(d0.kits[i]) : q.itemQty[i] ? String(q.itemQty[i]) : "")),
    requisitioner: d0?.requisitioner ?? "",
    deliveryDate: d0?.deliveryDate ?? "",
    shipVia: d0?.shipVia ?? "",
    shippingTerms: d0?.shippingTerms ?? "",
    remarks: (d0?.remarks ?? []).join("\n"),
    customise: d0?.customise ?? [],
    cheques: (d0?.cheques?.length ? d0.cheques : [{ mode: "CDC", date: null, amount: null }]).map((c) => ({
      mode: c.mode,
      date: c.date ?? "",
      amount: c.amount == null ? "" : String(c.amount),
    })),
  }));
  const [pages, setPages] = useState<({ on: boolean; off: string[] } | null)[]>(() => q.itemNames.map((_, i) => d0?.pages?.[i] ?? null));
  const [kitLines, setKitLines] = useState<Awaited<ReturnType<typeof poTemplateKits>> | null>(null);
  const [poNumber, setPoNumber] = useState(q.poNumber);
  const [saved, setSaved] = useState(!!q.poNumber);
  const { pending, run } = useAction();
  useEffect(() => {
    let live = true;
    poTemplateSetup().then((x) => {
      if (!live) return;
      setSetup(x);
      setV((cur) => ({
        ...cur,
        shippingTerms: cur.shippingTerms || x.shippingTerms,
        customise: x.customise.map((_, i) => cur.customise[i] ?? true),
      }));
    });
    poTemplateKits(q.id)
      .then((x) => live && setKitLines(x))
      .catch(() => live && setKitLines([]));
    return () => {
      live = false;
    };
  }, [q.id]);
  const edit = (patch: Partial<typeof v>) => {
    setV({ ...v, ...patch });
    setSaved(false);
  };
  const save = () =>
    run(
      () =>
        savePoTemplate(q.id, {
          kits: v.kits.map((k) => (k.trim() ? k.trim() : null)),
          requisitioner: v.requisitioner,
          deliveryDate: v.deliveryDate || null,
          shipVia: v.shipVia,
          shippingTerms: v.shippingTerms,
          remarks: v.remarks.split("\n").map((r) => r.trim()).filter(Boolean),
          customise: v.customise,
          pages,
          cheques: v.cheques.filter((c) => c.mode || c.date || c.amount).map((c) => ({ mode: c.mode, date: c.date || null, amount: c.amount ? c.amount : null })),
        }),
      {
        success: "PO template saved.",
        onDone: (n) => {
          setPoNumber(n ?? poNumber);
          setSaved(true);
          router.refresh();
        },
      },
    );
  const pdf = `/api/quotations/${q.id}/po-template`;
  const mobile = (target.mobile ?? "").replace(/\D/g, "").replace(/^(\d{10})$/, "91$1");
  const toast = useToast();
  const [logoV, setLogoV] = useState(0);
  const waPo = useWhatsAppPdf(saved ? `${pdf}?v=${encodeURIComponent(poNumber ?? "")}&l=${logoV}` : null, `PO ${poNumber ?? q.number} ${target.schoolName}`);
  const whatsapp = () => {
    const base = `${window.location.origin}/q/${q.shareToken}`;
    const text = `Dear Sir/Madam,\nAs discussed, here is purchase order ${poNumber ?? ""} for ${target.schoolName} against our quotation ${q.number}. Please check the quantities, sign, put the school stamp and send it back to us. The checklist of the kits you are ordering (every item, ticked) is from page 2. PDF attached; also here:\n${base}/po\n\nRegards,\n${me.name}\nWonder Learning`;
    toast(WHATSAPP_DONE[waPo.send(mobile, text)]);
  };
  const setCheque = (i: number, patch: Partial<(typeof v.cheques)[number]>) => edit({ cheques: v.cheques.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  // Owner, 8 Dec: PO value (kits × quoted rate) and the advance cheques must match before the PO template is made.
  const num = (s: string) => (s.trim() && Number.isFinite(Number(s.replace(/,/g, ""))) ? Number(s.replace(/,/g, "")) : null);
  const check = poPaymentCheck(q.itemPrices, { kits: v.kits.map(num), cheques: v.cheques.map((c) => ({ amount: num(c.amount) })) });

  return (
    <Modal
      title={`Send PO template · ${q.number}`}
      sub={`Our purchase order format in ${target.schoolName}'s name, for them to sign, stamp and send back. ${poNumber ? `PO No. ${poNumber}` : "The PO number is given when you save."}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>
            Close
          </button>
          <button className="btn pri" disabled={pending || (!saved && !check.ok)} onClick={save} title={check.ok ? undefined : check.error}>
            {pending ? "Saving…" : saved ? "Saved" : "Save"}
          </button>
        </>
      }
    >
      <SchoolLogoField quotationId={q.id} version={logoV} onChange={() => setLogoV((n) => n + 1)} />
      <h3 className="mt-4">Quantities (kits demanded)</h3>
      <p className="small muted">Quoted rate per kit × kits = PO value.</p>
      <div className="mt-2 flex flex-col gap-2">
        {q.itemNames.map((name, i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_96px] items-center gap-2">
            <label className="min-w-0" htmlFor={`pot-${i}`}>
              <span className="block truncate">{name}</span>
              <span className="small muted">
                Quoted {inrExact(q.itemPrices[i])}/kit
                {num(v.kits[i]) ? ` · ${inrExact(Math.round((num(v.kits[i]) ?? 0) * q.itemPrices[i] * 100) / 100)}` : ""}
              </span>
            </label>
            <input
              className="in text-right"
              id={`pot-${i}`}
              inputMode="numeric"
              placeholder="Kits"
              value={v.kits[i]}
              onChange={(e) => edit({ kits: v.kits.map((k, j) => (j === i ? e.target.value : k)) })}
            />
          </div>
        ))}
      </div>
      {kitLines?.some(Boolean) ? (
        <PoChecklistPicker
          lines={kitLines}
          kits={v.kits}
          pages={pages}
          onChange={(next) => {
            setPages(next);
            setSaved(false);
          }}
        />
      ) : null}
      <h3 className="mt-4">Order details</h3>
      <div className="fg2 mt-2">
        <Field label="Requisitioner" htmlFor="pot-req">
          <input className="in" id="pot-req" placeholder="School contact person" value={v.requisitioner} onChange={(e) => edit({ requisitioner: e.target.value })} />
        </Field>
        <Field label="Expected delivery date" htmlFor="pot-del">
          <DateInput id="pot-del" value={v.deliveryDate} onChange={(deliveryDate) => edit({ deliveryDate })} />
        </Field>
        <Field label="Ship via" htmlFor="pot-via">
          <input className="in" id="pot-via" placeholder="Transporter (optional)" value={v.shipVia} onChange={(e) => edit({ shipVia: e.target.value })} />
        </Field>
        <Field label="Shipping terms" htmlFor="pot-terms">
          <input className="in" id="pot-terms" value={v.shippingTerms} onChange={(e) => edit({ shippingTerms: e.target.value })} />
        </Field>
      </div>
      <Field label="Additional remarks (one per line)" htmlFor="pot-rem">
        <textarea
          className="ta"
          id="pot-rem"
          rows={3}
          placeholder={"School will be served with customised stuff\nAdd Hindi Swar TB, NB in LKG"}
          value={v.remarks}
          onChange={(e) => edit({ remarks: e.target.value })}
        />
      </Field>
      <h3 className="mt-2">Customised with school name &amp; logo</h3>
      <div className="mt-2 flex flex-col gap-1.5">
        {(setup?.customise ?? []).map((label, i) => (
          <label key={i} className="flex items-center justify-between gap-3 border-b border-line py-1.5 last:border-0">
            <span className="min-w-0">{label}</span>
            <span className="flex items-center gap-2 whitespace-nowrap">
              <span className={`small ${v.customise[i] ? "text-mint" : "faint"}`}>{v.customise[i] ? "YES" : "NO"}</span>
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={!!v.customise[i]}
                onChange={(e) => edit({ customise: v.customise.map((c, j) => (j === i ? e.target.checked : c)) })}
              />
            </span>
          </label>
        ))}
      </div>
      <h3 className="mt-4">Advance cheque / DD details</h3>
      <div className="mt-2 flex flex-col gap-2">
        {v.cheques.map((c, i) => (
          <div key={i} className="grid grid-cols-[96px_minmax(0,1fr)_110px_32px] items-center gap-2 max-[480px]:grid-cols-[84px_minmax(0,1fr)_92px_28px]">
            <select className="sel" aria-label="Payment type" value={c.mode} onChange={(e) => setCheque(i, { mode: e.target.value })}>
              {["CDC", "PDC", "DD", "NEFT"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <DateInput ariaLabel="Dated" value={c.date} onChange={(date) => setCheque(i, { date })} />
            <input className="in text-right" aria-label="Amount" inputMode="decimal" placeholder="₹" value={c.amount} onChange={(e) => setCheque(i, { amount: e.target.value })} />
            <button className="btn ghost sm px-1" aria-label="Remove row" onClick={() => edit({ cheques: v.cheques.filter((_, j) => j !== i) })}>
              <Icon name="x" size={14} />
            </button>
          </div>
        ))}
        {v.cheques.length < 4 ? (
          <button className="btn sm self-start" onClick={() => edit({ cheques: [...v.cheques, { mode: "PDC", date: "", amount: "" }] })}>
            <Icon name="plus" size={14} /> Add cheque
          </button>
        ) : null}
      </div>
      <div className={`mt-3 rounded-xl border p-3 ${check.ok ? "border-line bg-surf2" : "border-coral bg-coralsoft"}`} role="status">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="small muted">PO value</div>
            <b>{inrExact(check.value)}</b>
          </div>
          <div>
            <div className="small muted">Cheques / payments</div>
            <b>{inrExact(check.paid)}</b>
          </div>
          <div>
            <div className="small muted">{check.paid > check.value ? "Too much" : "Difference"}</div>
            <b className={check.ok ? "text-mint" : "text-coral"}>{check.ok ? "✓ Matches" : inrExact(Math.abs(Math.round((check.value - check.paid) * 100) / 100))}</b>
          </div>
        </div>
        {!check.ok ? <p className="small mt-2 text-coral">{check.error}</p> : null}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 min-[501px]:grid-cols-3">
        <a className={`btn justify-center ${saved ? "" : "pointer-events-none opacity-45"}`} aria-disabled={!saved} href={pdf} target="_blank" rel="noreferrer">
          Preview
        </a>
        <a className={`btn justify-center ${saved ? "" : "pointer-events-none opacity-45"}`} aria-disabled={!saved} href={`${pdf}?download=1`}>
          <Icon name="download" size={16} /> Download
        </a>
        <button className="btn pri justify-center" disabled={!saved || !mobile || !waPo.ready} onClick={whatsapp}>
          <Icon name="chat" size={16} /> {saved && !waPo.ready ? "Preparing PDF…" : "WhatsApp"}
        </button>
      </div>
      <p className="small muted mt-3">
        {saved ? "Saved. " : "Save first, then preview or send. "}
        The PO lists any items taken out or unticked under &quot;Material Exclude&quot;, and the checklist of the selected kits is attached from page 2. When the signed PO comes back, use Upload signed PO: the PO number is filled in for you.
      </p>
    </Modal>
  );
}

type KitLine = { name: string; color: string | null; sections: { title: string; items: string[] }[] } | null;

/** Round tick: green with a check when selected, empty when not. */
function TickButton({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-mint bg-mint text-white" : "border-line bg-surf text-transparent"}`}
    >
      <Icon name="check" size={15} />
    </button>
  );
}

/**
 * R48: which kits, and which of their items, the PO prints from page 2. Kits with a quantity are
 * selected by default (every kit while no quantity is filled in); untick an item to leave it out.
 */
function PoChecklistPicker({
  lines,
  kits,
  pages,
  onChange,
}: {
  lines: KitLine[];
  kits: string[];
  pages: ({ on: boolean; off: string[] } | null)[];
  onChange: (next: ({ on: boolean; off: string[] } | null)[]) => void;
}) {
  const anyQty = kits.some((k) => k.trim());
  const isOn = (i: number) => pages[i]?.on ?? (!anyQty || !!kits[i]?.trim());
  const set = (i: number, patch: Partial<{ on: boolean; off: string[] }>) =>
    onChange(lines.map((_, j) => (j === i ? { on: isOn(i), off: pages[i]?.off ?? [], ...patch } : (pages[j] ?? null))));
  return (
    <>
      <h3 className="mt-4">Kit checklist (from page 2)</h3>
      <p className="small muted">Tick the kits the school is ordering, then open a kit to untick any item it doesn&apos;t want. Unticked items are listed under &quot;Material Exclude&quot;.</p>
      <div className="mt-2 flex flex-col gap-2">
        {lines.map((l, i) => {
          if (!l) return null;
          const on = isOn(i);
          const off = new Set(pages[i]?.off ?? []);
          const total = l.sections.reduce((t, g) => t + g.items.length, 0);
          const kept = l.sections.reduce((t, g) => t + g.items.filter((it) => !off.has(it)).length, 0);
          return (
            <div key={i} className="rounded-lg border border-line" style={{ borderLeft: `4px solid ${l.color ?? "var(--brand)"}` }}>
              <div className="flex items-center gap-2.5 px-2.5 py-2">
                <TickButton on={on} label={`Include ${l.name}`} onClick={() => set(i, { on: !on })} />
                <span className="min-w-0 flex-1">
                  <b className={on ? "" : "faint line-through"}>{l.name}</b>
                  <span className="small muted block">{on ? `${kept} of ${total} items ticked` : "Not on the PO's checklist pages"}</span>
                </span>
              </div>
              {on ? (
                <details className="border-t border-line px-2.5 py-1.5">
                  <summary className="small cursor-pointer py-1 font-semibold">Items in this kit</summary>
                  <div className="mb-1 flex gap-2">
                    <button type="button" className="btn sm" onClick={() => set(i, { off: [] })}>
                      Tick all
                    </button>
                    <button type="button" className="btn sm" onClick={() => set(i, { off: l.sections.flatMap((g) => g.items) })}>
                      Untick all
                    </button>
                  </div>
                  {l.sections.map((g, gi) => (
                    <div key={gi} className="mt-1.5">
                      <div className="small muted font-semibold">{g.title.split(" | ")[0]}</div>
                      {g.items.map((it) => {
                        const ticked = !off.has(it);
                        return (
                          <div key={it} className="flex items-center gap-2.5 border-b border-line py-1 last:border-0">
                            <TickButton
                              on={ticked}
                              label={it}
                              onClick={() => set(i, { off: ticked ? [...off, it] : [...off].filter((x) => x !== it) })}
                            />
                            <span className={`min-w-0 ${ticked ? "" : "faint line-through"}`}>{it}</span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </details>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}
