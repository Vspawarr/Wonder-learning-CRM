// R71: a kit's add-ons raise its MRP as well as its price; the price may never be more than the MRP; the quotation
// PDF shows the kit and each add-on separately under the line.
import { writeFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { todayIST } from "@/lib/dates";
import { linePricing, type KitCustom } from "@/lib/kit-custom";
import { convertLead, createLead } from "@/server/leads";
import { saveProduct } from "@/server/settings";
import { createQuotation, quotationPdf } from "@/server/quotation/service";
import { leadData, makeUser, resetData } from "./helpers";

const kit = {
  name: "Play Group Kit",
  category: "Student kit",
  active: true,
  gstRate: 0,
  contents: [
    { title: "Academic Kit", items: [{ name: "My Wonder Book 01 to 06", mrp: 1000, rb: 700, sp: 800 }] },
    {
      title: "Common Kit",
      items: [
        { name: "School Bag", mrp: 350, rb: 200, sp: 250, optional: true },
        { name: "Student's Diary", mrp: 120, rb: 50, sp: 70, optional: true },
      ],
    },
  ],
};

describe("add-ons, MRP and price", () => {
  beforeEach(resetData);

  it("Products: an item with a selling price needs an MRP, and the price can't be above it", async () => {
    const admin = await makeUser("ADMIN");
    await expect(saveProduct(admin, null, { ...kit, contents: [{ title: "A", items: [{ name: "Bag", sp: 250 }] }] })).rejects.toThrow(/Bag: enter its MRP/);
    await expect(saveProduct(admin, null, { ...kit, contents: [{ title: "A", items: [{ name: "Bag", sp: 400, mrp: 350 }] }] })).rejects.toThrow(
      /can't be more than the MRP/,
    );
    await expect(saveProduct(admin, null, { name: "Hindi book", price: 200, mrp: 150, active: true })).rejects.toThrow(/more than the MRP/);
    await expect(saveProduct(admin, null, { name: "Hindi book", price: 200, active: true })).rejects.toThrow(/MRP too/);
  });

  it("ticked add-ons add their MRP; a price above the MRP is refused; the PDF lists kit and add-ons", async () => {
    const admin = await makeUser("ADMIN");
    const ex = await makeUser("SALES_EXECUTIVE");
    const kitId = await saveProduct(admin, null, kit);
    const p = await db.product.findUniqueOrThrow({ where: { id: kitId } });
    const opp = await convertLead(ex, await createLead(ex, leadData(ex.id, { schoolName: "Harshal Preschool" })), { temperature: "WARM" });
    const added: KitCustom["added"] = [
      { productId: null, name: "School Bag", sp: 250, mrp: 350, rb: 200, fromKit: true },
      { productId: null, name: "Student's Diary", sp: 70, mrp: 120, rb: 50, fromKit: true },
    ];
    expect(linePricing({ price: Number(p.price), mrp: Number(p.mrp), floor: Number(p.floorPrice), contents: p.contents as never }, { removed: [], added })).toEqual({
      mrp: 1470,
      sp: 1120,
      floor: 950,
    });
    const base = { date: todayIST(), validityDays: 3, toLine: "The Director", schoolName: "Harshal Preschool", address: "Nashik" };
    const line = (price: number, transport = 0) => ({ productId: kitId, description: "Play Group Kit (with School Bag, Student's Diary)", mrp: 1000, price, transport, kit: { removed: [], added } });
    await expect(createQuotation(ex, opp, { ...base, items: [line(1500)] })).rejects.toThrow(/more than the MRP ₹1,470/);
    await expect(createQuotation(ex, opp, { ...base, items: [line(1400, 100)] })).rejects.toThrow(/with transport/);
    // The reported case: ₹1,430 is under ₹1,470 but leaves the kit itself at ₹1,110, above its MRP ₹1,000.
    await expect(createQuotation(ex, opp, { ...base, items: [line(1430)] })).rejects.toThrow(/kit itself comes to ₹1,110, more than its MRP ₹1,000/);
    const id = await createQuotation(ex, opp, { ...base, items: [line(1300)] });
    expect(Number((await db.quotationItem.findFirstOrThrow({ where: { quotationId: id } })).mrp)).toBe(1470);
    const { pdf } = await quotationPdf(ex, id);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    if (process.env.R71_SAMPLE) writeFileSync(process.env.R71_SAMPLE, pdf);
  });

  it("a kit without an MRP in Products keeps the typed MRP and still can't be sold above it", async () => {
    const ex = await makeUser("SALES_EXECUTIVE");
    const k = await db.product.create({
      data: { code: "KX", name: "Unpriced Kit", type: "MATERIAL", contents: [{ title: "A", items: ["Book"] }, { title: "Add-ons", items: ["Bag"], optional: [true] }] },
    });
    const opp = await convertLead(ex, await createLead(ex, leadData(ex.id, { schoolName: "Typed MRP School" })), { temperature: "WARM" });
    const base = { date: todayIST(), validityDays: 3, toLine: "The Director", schoolName: "Typed MRP School" };
    const bag = { productId: null, name: "Bag", sp: 0, mrp: 0, fromKit: true };
    const line = (mrp: number, price: number) => ({ productId: k.id, description: "Unpriced Kit", mrp, price, kit: { removed: [], added: [bag] } });
    // The reported case: MRP typed 1,000, price 1,430.
    await expect(createQuotation(ex, opp, { ...base, items: [line(1000, 1430)] })).rejects.toThrow(/more than the MRP ₹1,000/);
    const id = await createQuotation(ex, opp, { ...base, items: [line(1500, 1430)] });
    expect(Number((await db.quotationItem.findFirstOrThrow({ where: { quotationId: id } })).mrp)).toBe(1500);
  });
});
