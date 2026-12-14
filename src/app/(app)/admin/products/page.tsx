import { db } from "@/lib/db";
import { inr } from "@/lib/format";
import { Empty, PageHeader, Pill } from "@/components/ui";
import { requireProductViewer } from "@/server/session";
import { canManageProducts } from "@/lib/permissions";
import type { KitSection } from "@/lib/quotation-text";
import { Icon } from "@/components/icons";
import { kindOf, type Kind } from "@/lib/kits";
import { DeleteProductButton, ProductButton, type ProductRow } from "./product-form";

export const metadata = { title: "Products" };

const money = (n: number | null, blank = "—") => (n === null ? <span className="faint">{blank}</span> : inr(n));

/** R68: products class-wise: each class kit with its compulsory and optional items; add-on items; support services. */
export default async function ProductsPage() {
  const user = await requireProductViewer();
  const canEdit = canManageProducts(user.role);
  const products = await db.product.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  const rows: ProductRow[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    price: p.price === null ? null : Number(p.price),
    mrp: p.mrp === null ? null : Number(p.mrp),
    floor: p.floorPrice === null ? null : Number(p.floorPrice),
    gstRate: p.gstRate === null ? null : Number(p.gstRate),
    active: p.active,
    contents: Array.isArray(p.contents) && p.contents.length ? (p.contents as KitSection[]) : null,
    color: p.color,
  }));
  const code = new Map(products.map((p) => [p.id, p.code]));
  const kits = rows.filter((p) => kindOf(p) === "kit");
  const sections: { kind: Kind; title: string; sub: string; list: ProductRow[] }[] = [
    {
      kind: "kit",
      title: "Class kits",
      sub: "One kit per class. Compulsory items are always in the kit; optional items are add-ons ticked on a quotation.",
      list: kits,
    },
    { kind: "item", title: "Add-on items", sub: "Other books and items a school can add to a kit.", list: rows.filter((p) => kindOf(p) === "item") },
    {
      kind: "service",
      title: "Support services",
      sub: "Same for every class; ticked on a quotation depending on the order. Printed with their MRP and selling price Nil.",
      list: rows.filter((p) => kindOf(p) === "service"),
    },
  ];

  return (
    <>
      <PageHeader
        title="Products"
        sub={`MRP, rock-bottom price and selling price for every class. ${canEdit ? "Only Directors and Admins can change them; every user's quotations use them." : "Set by the Director / Admin. The rock-bottom price is the lowest selling price you may quote; never show it to the school."}`}
      >
        {kits.some((k) => k.active) ? (
          <a className="btn" href="/api/products/checklist" target="_blank" rel="noreferrer">
            <Icon name="doc" size={16} /> Kit checklist (PDF)
          </a>
        ) : null}
      </PageHeader>

      {sections.map((sec) => (
        <section key={sec.kind} className="mb-5">
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2>{sec.title}</h2>
              <p className="small muted">{sec.sub}</p>
            </div>
            {canEdit ? <ProductButton kind={sec.kind} /> : null}
          </div>
          <div className="flex flex-col gap-2.5">
            {sec.list.map((p) => (
              <ProductCard key={p.id} p={p} code={code.get(p.id) ?? ""} canEdit={canEdit} />
            ))}
            {!sec.list.length ? (
              <div className="card">
                <Empty>Nothing here yet.</Empty>
              </div>
            ) : null}
          </div>
        </section>
      ))}
    </>
  );
}

function ProductCard({ p, code, canEdit }: { p: ProductRow; code: string; canEdit: boolean }) {
  const kind = kindOf(p);
  const items = p.contents?.flatMap((g) => g.items.map((_, i) => !!g.optional?.[i])) ?? [];
  const optional = items.filter(Boolean).length;
  return (
    <div className="card p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <b className="inline-flex items-center gap-2">
            {p.color ? <span className="inline-block h-3 w-3 rounded-full" style={{ background: p.color }} aria-hidden="true" /> : null}
            {p.name}
          </b>
          <div className="small muted">
            {code}
            {kind === "item" && p.category ? ` · ${p.category}` : ""}
            {kind === "kit" ? ` · ${items.length - optional} compulsory, ${optional} optional item${optional === 1 ? "" : "s"}` : ""}
            {p.gstRate ? ` · GST ${p.gstRate}%` : ""}
          </div>
        </div>
        {!p.active ? <Pill>Inactive</Pill> : null}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
        <div>
          <div className="small muted">MRP</div>
          <b>{money(p.mrp, "Not set")}</b>
        </div>
        <div>
          <div className="small muted">Rock bottom</div>
          <b>{kind === "service" ? <span className="faint">—</span> : money(p.floor, "No limit")}</b>
        </div>
        <div>
          <div className="small muted">Selling price</div>
          <b>{kind === "service" ? "Nil" : money(p.price, "Not set")}</b>
        </div>
      </div>
      {kind === "kit" ? (
        <details className="mt-2">
          <summary className="small cursor-pointer font-semibold text-brand">Items in this kit</summary>
          {p.contents!.map((g, gi) => (
            <div key={gi} className="mt-2">
              <div className="small font-semibold">{g.title.split(" | ")[0]}</div>
              {g.items.map((it, i) => {
                const pr = g.prices?.[i];
                const opt = !!g.optional?.[i];
                return (
                  <div key={i} className="flex flex-wrap items-center gap-x-3 border-b border-line py-1 text-sm last:border-0">
                    <span className="min-w-0 flex-1">
                      {it} <span className={`small ${opt ? "text-coral" : "text-ink3"}`}>{opt ? "optional" : "compulsory"}</span>
                    </span>
                    <span className="small muted whitespace-nowrap">
                      {pr ? `MRP ${inr(pr.mrp)} · RB ${pr.rb == null ? "—" : inr(pr.rb)} · ${inr(pr.sp)}` : "no price"}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
          <a className="btn sm mt-2" href={`/api/products/checklist?ids=${p.id}`} target="_blank" rel="noreferrer">
            Checklist (PDF)
          </a>
        </details>
      ) : null}
      {canEdit ? (
        <div className="mt-2 flex gap-1.5">
          <ProductButton product={p} />
          <DeleteProductButton product={p} />
        </div>
      ) : null}
    </div>
  );
}
