// Kit checklists: which kits to print and the PDF itself.
import { db } from "@/lib/db";
import { customSections, isCustomised, type KitCustom } from "@/lib/kit-custom";
import type { KitSection } from "@/lib/quotation-text";
import { renderChecklistPdf, type ChecklistKit } from "./checklist-pdf";

const asSections = (v: unknown): KitSection[] =>
  Array.isArray(v) ? v.filter((x): x is KitSection => !!x && typeof x.title === "string" && Array.isArray(x.items)) : [];

/** Active kits (products with contents), optionally only these ids, in catalogue order. */
export async function checklistKits(ids?: string[]): Promise<ChecklistKit[]> {
  const rows = await db.product.findMany({
    where: { ...(ids?.length ? { id: { in: ids } } : { active: true }) },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { name: true, color: true, contents: true },
  });
  // R68: on the full catalogue checklist, optional add-ons are marked as such.
  const marked = (c: KitSection[]) => c.map((g) => ({ ...g, items: g.items.map((it, i) => (g.optional?.[i] ? `${it} (optional)` : it)) }));
  return rows.map((p) => ({ name: p.name, color: p.color, contents: marked(asSections(p.contents)) })).filter((k) => k.contents.length);
}

export async function checklistPdf(ids?: string[]) {
  const kits = await checklistKits(ids);
  return kits.length ? renderChecklistPdf(kits) : null;
}

/** The kits a quotation quotes, as changed for this school (removed items left out, added ones listed). */
export async function quotationChecklistKits(quotationId: string): Promise<ChecklistKit[]> {
  const items = await db.quotationItem.findMany({
    where: { quotationId, productId: { not: null } },
    orderBy: { sortOrder: "asc" },
    select: { kit: true, product: { select: { name: true, color: true, contents: true } } },
  });
  const quoted: ChecklistKit[] = items
    .map((i) => {
      const custom = i.kit as KitCustom | null;
      const contents = asSections(i.product!.contents);
      // Items taken out are left off; items added get their own group. The page title stays the kit's name.
      return { name: i.product!.name, color: i.product!.color, contents: customSections(contents, custom) };
    })
    .filter((k) => k.contents.length);
  return quoted;
}

/**
 * R48: each quotation line as a kit checklist (as changed for this school), or null for a line that
 * isn't a kit. Lines keep the quotation's order, so they match the PO template's kit quantities.
 */
export async function quotationKitLines(quotationId: string): Promise<({ kit: ChecklistKit; removed: string[] } | null)[]> {
  const items = await db.quotationItem.findMany({
    where: { quotationId },
    orderBy: { sortOrder: "asc" },
    select: { kit: true, product: { select: { name: true, color: true, contents: true } } },
  });
  return items.map((i) => {
    if (!i.product) return null;
    const custom = i.kit as KitCustom | null;
    const contents = asSections(i.product.contents);
    const kit = { name: i.product.name, color: i.product.color, contents: customSections(contents, custom) };
    return kit.contents.length ? { kit, removed: isCustomised(custom) ? custom.removed : [] } : null;
  });
}

/** For a quotation: the kits it quotes (as changed for this school), or every active kit when it quotes none. */
export async function checklistForQuotation(quotationId: string) {
  const quoted = await quotationChecklistKits(quotationId);
  return quoted.length ? renderChecklistPdf(quoted) : checklistPdf();
}

export const CHECKLIST_FILE = "Kit-checklist.pdf";
