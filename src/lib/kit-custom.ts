// A kit changed for one school on a quotation: items taken out (to lower the price) and optional
// items added. Prices come from the kit's item prices and the optional items' prices (Settings → Products).
import type { ItemPrice, KitSection } from "./quotation-text";

/**
 * An item added to a kit on a quotation: another product (productId set), or one of the kit's own
 * optional add-ons (R68: fromKit, productId null). rb = its rock-bottom price.
 */
export type KitAdd = { productId: string | null; name: string; sp: number; mrp: number; rb?: number | null; fromKit?: boolean };
export type KitCustom = { removed: string[]; added: KitAdd[] };

export const emptyCustom = (): KitCustom => ({ removed: [], added: [] });
export const isCustomised = (c: KitCustom | null | undefined): c is KitCustom => !!c && (c.removed.length > 0 || c.added.length > 0);

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Price of a kit item by name (first match), or null if it has none. */
export function itemPrice(sections: KitSection[], name: string): ItemPrice | null {
  for (const s of sections) {
    const i = s.items.indexOf(name);
    if (i >= 0) return s.prices?.[i] ?? null;
  }
  return null;
}

/** How much the changes add to (or, if negative, take off) the kit's selling price, MRP and rock-bottom. */
export function customDelta(sections: KitSection[], c: KitCustom | null | undefined): { sp: number; mrp: number; rb: number } {
  if (!c) return { sp: 0, mrp: 0, rb: 0 };
  let sp = 0;
  let mrp = 0;
  let rb = 0;
  for (const name of c.removed) {
    const p = itemPrice(sections, name);
    if (p) {
      sp -= p.sp;
      mrp -= p.mrp;
      rb -= p.rb ?? 0;
    }
  }
  for (const a of c.added) {
    sp += a.sp;
    mrp += a.mrp;
    rb += a.rb ?? 0;
  }
  return { sp: r2(sp), mrp: r2(mrp), rb: r2(rb) };
}

/** Line text for the quotation: "Nursery Focus Kit (without Shape Kit; with Bag, Diary)". */
export function customLabel(kitName: string, c: KitCustom | null | undefined) {
  if (!isCustomised(c)) return kitName;
  const parts = [c.removed.length ? `without ${c.removed.join(", ")}` : "", c.added.length ? `with ${c.added.map((a) => a.name).join(", ")}` : ""];
  return `${kitName} (${parts.filter(Boolean).join("; ")})`.slice(0, 200);
}

/** R68: is this item one of the kit's optional add-ons? */
export const isOptionalItem = (sections: KitSection[], name: string) => sections.some((s) => s.items.some((it, i) => it === name && !!s.optional?.[i]));

/**
 * The kit's checklist groups for one school: compulsory items, the optional add-ons ticked for it (in
 * their own group), and other products added under "Added for this school". Items taken out (older
 * quotations) are left off.
 */
export function customSections(sections: KitSection[], c: KitCustom | null | undefined): KitSection[] {
  const hasOptional = sections.some((s) => s.optional?.some(Boolean));
  if (!isCustomised(c) && !hasOptional) return sections;
  const removed = c?.removed ?? [];
  const added = c?.added ?? [];
  const ticked = new Set(added.filter((a) => a.fromKit).map((a) => a.name));
  const others = added.filter((a) => !a.fromKit);
  const gone = (s: KitSection, i: number) => removed.includes(s.items[i]) || (!!s.optional?.[i] && !ticked.has(s.items[i]));
  const kept = sections
    .map((s) => {
      const idx = s.items.map((_, i) => i).filter((i) => !gone(s, i));
      // A count like "Common Kit | 19 objects" is no longer right once something is taken out.
      const title = idx.length < s.items.length ? s.title.split(" | ")[0] : s.title;
      return { title, items: idx.map((i) => s.items[i]), ...(s.prices ? { prices: idx.map((i) => s.prices![i]) } : {}) };
    })
    .filter((s) => s.items.length);
  return others.length ? [...kept, { title: "Added for this school", items: others.map((a) => a.name) }] : kept;
}

/** R68: what a quotation line's prices are made of. Product prices from Settings → Products. */
export type PricedProduct = { price: number | null; mrp: number | null; floor: number | null; contents: KitSection[] | null };

/**
 * MRP (fixed), default selling price and rock-bottom of a product line with its add-ons ticked.
 * mrp / sp are null when the product itself has none set in Products (then the typed MRP / price is used and
 * ticking add-ons moves it by their prices). floor is null when neither the product nor its add-ons have a
 * rock-bottom price (then any price is allowed).
 */
export function linePricing(p: PricedProduct, c: KitCustom | null | undefined): { mrp: number | null; sp: number | null; floor: number | null } {
  const delta = customDelta(p.contents ?? [], c);
  const hasRb = p.floor != null || (c?.added ?? []).some((a) => a.rb != null);
  return {
    mrp: p.mrp == null ? null : r2(p.mrp + delta.mrp),
    sp: p.price == null ? null : r2(p.price + delta.sp),
    floor: hasRb ? r2((p.floor ?? 0) + delta.rb) : null,
  };
}

/** R68: a kit's optional add-on items with their prices, in catalogue order. */
export function optionalItems(sections: KitSection[]): KitAdd[] {
  return sections.flatMap((s) =>
    s.items.flatMap((name, i) => {
      if (!s.optional?.[i]) return [];
      const p = s.prices?.[i];
      return [{ productId: null, name, sp: p?.sp ?? 0, mrp: p?.mrp ?? 0, rb: p?.rb ?? null, fromKit: true }];
    }),
  );
}
