// R69: the "One Box Solution 2027-28" checklist replaces all earlier products.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CATALOGUE, ONE_BOX_KITS, SUPPORT_SERVICES } from "@/lib/kits";
import { customSections } from "@/lib/kit-custom";

describe("One Box catalogue", () => {
  it("has the sheet's four class kits, their item counts and optional add-ons, and six support services", () => {
    expect(ONE_BOX_KITS.map((k) => k.name)).toEqual(["Play Group Kit", "Nursery Kit", "LKG Kit", "UKG Kit"]);
    // Each heading's count ("Common Kit | 14 items", "Academic Kit | 6 Text Books" = one set) matches its items.
    for (const k of ONE_BOX_KITS)
      for (const g of k.contents) {
        const n = Number(/\| (\d+) items/.exec(g.title)?.[1] ?? NaN);
        if (Number.isFinite(n)) expect(g.items, `${k.name} – ${g.title}`).toHaveLength(n);
      }
    const optional = (name: string) => ONE_BOX_KITS.find((k) => k.name === name)!.contents.flatMap((g) => g.items.filter((_, i) => g.optional?.[i]));
    expect(optional("Play Group Kit")).toEqual([]);
    expect(optional("Nursery Kit")).toEqual([]);
    expect(optional("LKG Kit")).toHaveLength(2);
    expect(optional("UKG Kit")).toHaveLength(6);
    // Unticked add-ons are left off the school's kit.
    expect(customSections(ONE_BOX_KITS[3].contents, null).map((g) => g.title)).not.toContain("Optional Add-ons");
    expect(SUPPORT_SERVICES).toHaveLength(6);
    expect(CATALOGUE).toHaveLength(10);
    expect(CATALOGUE.every((p) => p.price === null || p.price === 0)).toBe(true); // the sheet has no prices
  });

  it("the migration loaded exactly this list", () => {
    const sql = readFileSync("prisma/migrations/20261214120000_one_box_catalogue/migration.sql", "utf8");
    for (const k of ONE_BOX_KITS) expect(sql).toContain(JSON.stringify(k.contents).replace(/'/g, "''"));
    for (const s of SUPPORT_SERVICES) expect(sql).toContain(`'${s}'`);
    expect(sql).toMatch(/DELETE FROM "Product" WHERE "id" IN \(SELECT "id" FROM "_old_product"\)/);
  });
});
