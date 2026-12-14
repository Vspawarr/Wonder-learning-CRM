"use client";

import { useState } from "react";
import { Field, Modal, useAction } from "@/components/client";
import { Icon } from "@/components/icons";
import { deleteProduct, saveProduct } from "@/app/actions";
import { itemsTotal, type KitSection } from "@/lib/quotation-text";
import { OTHER_BOOKS_CATEGORY, SUPPORT_SERVICE_CATEGORY, kindOf, type Kind } from "@/lib/kits";

export type ProductRow = {
  id: string;
  name: string;
  category: string | null;
  price: number | null;
  mrp: number | null;
  floor: number | null;
  gstRate: number | null;
  active: boolean;
  contents: KitSection[] | null;
  color: string | null;
};

type ItemDraft = { name: string; mrp: string; rb: string; sp: string; optional: boolean };
type GroupDraft = { title: string; items: ItemDraft[] };

const str = (n: number | null | undefined) => (n == null ? "" : String(n));
const num = (v: string) => (v.trim() === "" || !Number.isFinite(Number(v)) ? null : Number(v));
const rs = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const emptyItem = (): ItemDraft => ({ name: "", mrp: "", rb: "", sp: "", optional: false });

const toGroups = (c: KitSection[] | null): GroupDraft[] =>
  (c ?? []).map((g) => ({
    title: g.title,
    items: g.items.map((name, i) => {
      const p = g.prices?.[i];
      return { name, mrp: str(p?.mrp), rb: str(p?.rb), sp: str(p?.sp), optional: !!g.optional?.[i] };
    }),
  }));
/** The groups as the kit's contents, for the running totals. */
const toSections = (groups: GroupDraft[]): KitSection[] =>
  groups.map((g) => {
    const items = g.items.filter((i) => i.name.trim());
    return {
      title: g.title,
      items: items.map((i) => i.name),
      prices: items.map((i) => (num(i.sp) == null && num(i.mrp) == null ? null : { sp: num(i.sp) ?? 0, mrp: num(i.mrp) ?? 0, rb: num(i.rb) })),
      optional: items.map((i) => i.optional),
    };
  });

export function ProductButton({ product, kind: newKind }: { product?: ProductRow; kind?: Kind }) {
  const kind: Kind = product ? kindOf(product) : (newKind ?? "kit");
  const init = () => ({
    name: product?.name ?? "",
    category: product?.category ?? (kind === "service" ? SUPPORT_SERVICE_CATEGORY : kind === "item" ? OTHER_BOOKS_CATEGORY : "Student kit"),
    price: str(product?.price),
    mrp: str(product?.mrp),
    floorPrice: str(product?.floor),
    gstRate: str(product?.gstRate ?? 0),
    active: product?.active ?? true,
    color: product?.color ?? "",
    groups: product?.contents?.length ? toGroups(product.contents) : kind === "kit" ? [{ title: "Class Connect", items: [emptyItem()] }] : [],
  });
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(init);
  const { pending, run } = useAction();
  const close = () => setOpen(false);
  const show = () => {
    setV(init());
    setOpen(true);
  };
  const total = kind === "kit" ? itemsTotal(toSections(v.groups)) : null;
  const setGroup = (gi: number, g: Partial<GroupDraft>) => setV({ ...v, groups: v.groups.map((x, j) => (j === gi ? { ...x, ...g } : x)) });
  const setItem = (gi: number, ii: number, it: Partial<ItemDraft>) =>
    setGroup(gi, { items: v.groups[gi].items.map((x, j) => (j === ii ? { ...x, ...it } : x)) });

  const save = () =>
    run(
      () =>
        saveProduct(product?.id ?? null, {
          name: v.name,
          category: v.category,
          price: kind === "service" ? 0 : v.price,
          mrp: v.mrp,
          floorPrice: kind === "service" ? "" : v.floorPrice,
          gstRate: v.gstRate,
          active: v.active,
          color: v.color,
          contents:
            kind === "kit"
              ? v.groups.map((g) => ({
                  title: g.title,
                  items: g.items.filter((i) => i.name.trim()).map((i) => ({ name: i.name, sp: i.sp, mrp: i.mrp, rb: i.rb, optional: i.optional })),
                }))
              : null,
        }),
      { success: "Product saved.", onDone: close },
    );

  const label = kind === "kit" ? "class kit" : kind === "service" ? "support service" : "add-on item";
  return (
    <>
      {product ? (
        <button className="btn sm" onClick={show}>
          Edit
        </button>
      ) : (
        <button className={kind === "kit" ? "btn pri" : "btn"} onClick={show}>
          <Icon name="plus" size={16} /> Add {label}
        </button>
      )}
      {open ? (
        <Modal
          title={product ? `Edit ${product.name}` : `Add ${label}`}
          sub="New quotations use these prices straight away; quotations, orders and invoices already made keep their own. The rock-bottom price is for staff only and never printed."
          wide={kind === "kit"}
          onClose={close}
          footer={
            <>
              <button className="btn" onClick={close}>
                Cancel
              </button>
              <button className="btn pri" disabled={pending} onClick={save}>
                Save
              </button>
            </>
          }
        >
          <div className="fg2">
            <Field label={kind === "kit" ? "Class kit name *" : "Name *"} htmlFor="p-name">
              <input
                className="in"
                id="p-name"
                placeholder={kind === "kit" ? "e.g. LKG Kit" : ""}
                value={v.name}
                onChange={(e) => setV({ ...v, name: e.target.value })}
              />
            </Field>
            <Field label="Status" htmlFor="p-active">
              <select className="sel" id="p-active" value={v.active ? "1" : "0"} onChange={(e) => setV({ ...v, active: e.target.value === "1" })}>
                <option value="1">Active</option>
                <option value="0">Inactive (hidden from new quotations)</option>
              </select>
            </Field>
            {kind === "item" ? (
              <Field label="Category" htmlFor="p-cat">
                <input className="in" id="p-cat" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })} />
              </Field>
            ) : null}
            <Field label="GST (%)" htmlFor="p-gst">
              <input
                className="in"
                id="p-gst"
                type="number"
                min={0}
                max={100}
                step="0.01"
                value={v.gstRate}
                onChange={(e) => setV({ ...v, gstRate: e.target.value })}
              />
            </Field>
          </div>

          {kind !== "kit" ? (
            <div className="fg2">
              <Field label="MRP (₹)" htmlFor="p-mrp">
                <input
                  className="in"
                  id="p-mrp"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Not set"
                  value={v.mrp}
                  onChange={(e) => setV({ ...v, mrp: e.target.value })}
                />
              </Field>
              {kind === "item" ? (
                <>
                  <Field label="Rock-bottom price (₹, staff only)" htmlFor="p-rb">
                    <input
                      className="in"
                      id="p-rb"
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="No limit"
                      value={v.floorPrice}
                      onChange={(e) => setV({ ...v, floorPrice: e.target.value })}
                    />
                  </Field>
                  <Field label="Selling price (₹, before GST)" htmlFor="p-price">
                    <input
                      className="in"
                      id="p-price"
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="Not set"
                      value={v.price}
                      onChange={(e) => setV({ ...v, price: e.target.value })}
                    />
                  </Field>
                </>
              ) : (
                <Field label="Selling price" htmlFor="p-nil">
                  <input className="in" id="p-nil" value="Nil (free)" disabled />
                </Field>
              )}
            </div>
          ) : (
            <>
              <p className="small muted">
                Add the kit&apos;s items in groups (Class Connect, Home Connect, Skill Booster, Essential Kit…). Each item has an MRP, a rock-bottom price and a
                selling price. <b>Compulsory</b> items are always in the kit; <b>optional</b> items are add-ons a salesperson can tick on a quotation. The
                kit&apos;s prices are the totals of its compulsory items.
              </p>
              {v.groups.map((g, gi) => (
                <div key={gi} className="rounded-lg border border-line p-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      className="in font-semibold"
                      aria-label={`Group ${gi + 1} name`}
                      placeholder="Group name, e.g. Home Connect"
                      value={g.title}
                      onChange={(e) => setGroup(gi, { title: e.target.value })}
                    />
                    <button
                      className="btn ghost sm"
                      aria-label={`Remove group ${g.title || gi + 1}`}
                      onClick={() => setV({ ...v, groups: v.groups.filter((_, j) => j !== gi) })}
                    >
                      <Icon name="x" size={14} />
                    </button>
                  </div>
                  <div className="small mt-2 hidden grid-cols-[minmax(0,1fr)_80px_80px_80px_126px_32px] gap-1.5 px-0.5 font-semibold text-ink3 min-[701px]:grid">
                    <span>Item</span>
                    <span>MRP</span>
                    <span>Rock bottom</span>
                    <span>Selling</span>
                    <span>Type</span>
                    <span />
                  </div>
                  {g.items.map((it, ii) => (
                    <div
                      key={ii}
                      className="mt-1.5 grid grid-cols-3 gap-1.5 border-b border-line pb-1.5 last:border-0 min-[701px]:grid-cols-[minmax(0,1fr)_80px_80px_80px_126px_32px] min-[701px]:border-0 min-[701px]:pb-0"
                    >
                      <input
                        className="in col-span-3 min-[701px]:col-span-1"
                        aria-label={`Item ${ii + 1} in ${g.title || "group"}`}
                        placeholder="Item name"
                        value={it.name}
                        onChange={(e) => setItem(gi, ii, { name: e.target.value })}
                      />
                      {(["mrp", "rb", "sp"] as const).map((k) => (
                        <input
                          key={k}
                          className="in text-right"
                          aria-label={`${k === "mrp" ? "MRP" : k === "rb" ? "Rock bottom" : "Selling price"}, ${it.name || `item ${ii + 1}`}`}
                          inputMode="decimal"
                          placeholder={k === "mrp" ? "MRP" : k === "rb" ? "Rock btm" : "Selling"}
                          value={it[k]}
                          onChange={(e) => setItem(gi, ii, { [k]: e.target.value })}
                        />
                      ))}
                      <select
                        className="sel col-span-2 min-[701px]:col-span-1"
                        aria-label={`Compulsory or optional, ${it.name || `item ${ii + 1}`}`}
                        value={it.optional ? "opt" : "req"}
                        onChange={(e) => setItem(gi, ii, { optional: e.target.value === "opt" })}
                      >
                        <option value="req">Compulsory</option>
                        <option value="opt">Optional</option>
                      </select>
                      <button
                        className="btn ghost sm justify-center px-1"
                        aria-label={`Remove ${it.name || `item ${ii + 1}`}`}
                        onClick={() => setGroup(gi, { items: g.items.filter((_, j) => j !== ii) })}
                      >
                        <Icon name="x" size={14} />
                      </button>
                    </div>
                  ))}
                  <button className="btn sm mt-2" onClick={() => setGroup(gi, { items: [...g.items, emptyItem()] })}>
                    <Icon name="plus" size={14} /> Add item
                  </button>
                </div>
              ))}
              <button className="btn sm self-start" onClick={() => setV({ ...v, groups: [...v.groups, { title: "", items: [emptyItem()] }] })}>
                <Icon name="plus" size={14} /> Add group
              </button>
              <div className="rounded-lg bg-surf2 p-2.5 small">
                {total ? (
                  <>
                    Kit (compulsory items): MRP <b>{rs(total.mrp)}</b> · Rock bottom <b>{total.rb == null ? "not set" : rs(total.rb)}</b> · Selling{" "}
                    <b>{rs(total.sp)}</b>
                  </>
                ) : (
                  "Enter item prices to price the kit."
                )}
              </div>
              <Field label="Checklist colour" htmlFor="p-color">
                <span className="flex items-center gap-2">
                  <input
                    type="color"
                    id="p-color"
                    className="h-10 w-14 cursor-pointer rounded-lg border border-line bg-surf"
                    value={v.color || "#6c2d91"}
                    onChange={(e) => setV({ ...v, color: e.target.value })}
                  />
                  <span className="small muted">{v.color ? v.color : "Default (purple)"}</span>
                </span>
              </Field>
            </>
          )}
        </Modal>
      ) : null}
    </>
  );
}

export function DeleteProductButton({ product }: { product: { id: string; name: string } }) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();
  return (
    <>
      <button className="btn sm ghost" onClick={() => setOpen(true)} aria-label={`Delete ${product.name}`}>
        Delete
      </button>
      {open ? (
        <Modal
          title={`Delete ${product.name}?`}
          onClose={() => setOpen(false)}
          footer={
            <>
              <button className="btn" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button
                className="btn bad"
                disabled={pending}
                onClick={() => run(() => deleteProduct(product.id), { success: `${product.name} deleted.`, onDone: () => setOpen(false) })}
              >
                {pending ? "Deleting…" : "Delete product"}
              </button>
            </>
          }
        >
          <p>It will no longer appear in product lists.</p>
          <p className="small muted mt-2">
            Quotations, sales orders and invoices that already include it are not changed. If you may sell it again later, use Edit → Inactive instead.
          </p>
        </Modal>
      ) : null}
    </>
  );
}
