// R68: class-wise products with MRP / rock-bottom / selling price (Directors and Admins only), compulsory and
// optional kit items, and support services (MRP shown, selling price nil) ticked on a quotation.
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { todayIST } from "@/lib/dates";
import { customSections, linePricing, type KitCustom } from "@/lib/kit-custom";
import type { KitSection } from "@/lib/quotation-text";
import { SUPPORT_SERVICE_CATEGORY } from "@/lib/kits";
import { convertLead, createLead } from "@/server/leads";
import { saveProduct } from "@/server/settings";
import { createQuotation, quotationForEdit, quotationPdf, updateQuotation } from "@/server/quotation/service";
import { quotationKitLines } from "@/server/products/checklist";
import { leadData, makeUser, resetData } from "./helpers";

const lkg = {
  name: "LKG Kit",
  category: "Student kit",
  active: true,
  gstRate: 0,
  contents: [
    {
      title: "Class Connect",
      items: [
        { name: "Book 1 to 9", mrp: 2450, rb: 1700, sp: 1850 },
        { name: "Note book 5", mrp: 350, rb: 200, sp: 225 },
      ],
    },
    {
      title: "Essential Kit",
      items: [
        { name: "Bag", mrp: 350, rb: 220, sp: 250 },
        { name: "Memory Album", mrp: 200, rb: 90, sp: 110, optional: true },
      ],
    },
  ],
};

describe("products: prices and who sets them", () => {
  beforeEach(resetData);

  it("only Directors and Admins edit; a kit is priced from its compulsory items", async () => {
    const admin = await makeUser("ADMIN");
    const head = await makeUser("SALES_HEAD");
    await expect(saveProduct(head, null, lkg)).rejects.toThrow(/Director or Admin/);
    const id = await saveProduct(admin, null, lkg);
    const p = await db.product.findUniqueOrThrow({ where: { id } });
    // Book + notebook + bag; the optional Memory Album is not in the kit price.
    expect([Number(p.mrp), Number(p.floorPrice), Number(p.price)]).toEqual([3150, 2120, 2325]);
    expect((p.contents as KitSection[])[1].optional).toEqual([false, true]);
    await expect(saveProduct(admin, null, { ...lkg, contents: [{ title: "X", items: [{ name: "Bag", mrp: 350, rb: 300, sp: 250 }] }] })).rejects.toThrow(
      /rock-bottom/,
    );
    const svc = await saveProduct(admin, null, {
      name: "Teachers Manual",
      category: SUPPORT_SERVICE_CATEGORY,
      mrp: 500,
      price: 900,
      floorPrice: 100,
      active: true,
    });
    const s = await db.product.findUniqueOrThrow({ where: { id: svc } });
    expect([Number(s.price), s.floorPrice, Number(s.mrp), s.code]).toEqual([0, null, 500, expect.stringMatching(/^S\d+$/)]);
  });

  it("works out MRP, selling and rock bottom of a kit line with add-ons", () => {
    const contents: KitSection[] = [
      {
        title: "A",
        items: ["Book", "Album"],
        prices: [
          { sp: 100, mrp: 150, rb: 80 },
          { sp: 20, mrp: 40, rb: 10 },
        ],
        optional: [false, true],
      },
    ];
    const kit: KitCustom = { removed: [], added: [{ productId: null, name: "Album", sp: 20, mrp: 40, rb: 10, fromKit: true }] };
    expect(linePricing({ price: 100, mrp: 150, floor: 80, contents }, null)).toEqual({ mrp: 150, sp: 100, floor: 80 });
    expect(linePricing({ price: 100, mrp: 150, floor: 80, contents }, kit)).toEqual({ mrp: 190, sp: 120, floor: 90 });
    expect(linePricing({ price: 100, mrp: 150, floor: null, contents: null }, null).floor).toBeNull();
    // Optional items print only when ticked.
    expect(customSections(contents, null)[0].items).toEqual(["Book"]);
    expect(customSections(contents, kit)[0].items).toEqual(["Book", "Album"]);
  });
});

describe("quotations follow the price list", () => {
  beforeEach(resetData);

  it("fixed MRP, selling price not below rock bottom, optional add-ons and support services", async () => {
    const admin = await makeUser("ADMIN");
    const ex = await makeUser("SALES_EXECUTIVE");
    const kitId = await saveProduct(admin, null, lkg);
    const svc = await saveProduct(admin, null, { name: "Teachers Training- 1 (Cumulative)", category: SUPPORT_SERVICE_CATEGORY, mrp: 5000, active: true });
    const opp = await convertLead(ex, await createLead(ex, leadData(ex.id, { schoolName: "Price Rule School" })), { temperature: "WARM" });
    const base = { date: todayIST(), validityDays: 7, toLine: "The Director", schoolName: "Price Rule School", address: "Pune" };
    const line = (price: number, kit: KitCustom | null = null) => ({ productId: kitId, description: "LKG Kit", mrp: 1, price, transport: 0, kit });

    await expect(createQuotation(ex, opp, { ...base, items: [line(2000)] })).rejects.toThrow(/below the rock-bottom price ₹2,120/);
    // Ticking the optional album (sent with a wrong price) uses the catalogue's prices: rock bottom 2,120 + 90.
    const album = { productId: null, name: "Memory Album", sp: 1, mrp: 1, rb: 0, fromKit: true };
    await expect(createQuotation(ex, opp, { ...base, items: [line(2150, { removed: ["Bag"], added: [album] })] })).rejects.toThrow(/₹2,210/);
    const id = await createQuotation(ex, opp, { ...base, items: [line(2210, { removed: ["Bag"], added: [album] })], services: [svc] });

    const q = await db.quotation.findUniqueOrThrow({ where: { id }, include: { items: true } });
    // MRP comes from the price list (3,150 + album 200), whatever was typed; compulsory items can't be taken out.
    expect(Number(q.items[0].mrp)).toBe(3350);
    expect((q.items[0].kit as KitCustom).removed).toEqual([]);
    expect((q.items[0].kit as KitCustom).added[0]).toMatchObject({ name: "Memory Album", sp: 110, mrp: 200, rb: 90 });
    expect(q.services).toEqual([{ productId: svc, name: "Teachers Training- 1 (Cumulative)", mrp: 5000 }]);
    const [kitLine] = await quotationKitLines(id);
    expect(kitLine!.kit.contents.flatMap((g) => g.items)).toEqual(["Book 1 to 9", "Note book 5", "Bag", "Memory Album"]);

    expect((await quotationForEdit(ex, id)).services).toEqual([svc]);
    await expect(updateQuotation(ex, id, { ...base, items: [{ productId: svc, description: "x", mrp: 0, price: 0 }] })).rejects.toThrow(/support service/);
    const { pdf } = await quotationPdf(ex, id);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  });
});
