// R73: number of kits on quotation lines; total quote value = kits × price.
import { writeFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { todayIST } from "@/lib/dates";
import { convertLead, createLead } from "@/server/leads";
import { oppDetail } from "@/server/queries";
import { createQuotation, markQuotationSent, quotationForEdit, quotationPdf, reviseQuotation } from "@/server/quotation/service";
import { leadData, makeUser, resetData } from "./helpers";

describe("kits on quotations", () => {
  beforeEach(resetData);

  it("stores kits per line, totals kits × price, and carries them to edit, revise and the PDF", async () => {
    const ex = await makeUser("SALES_EXECUTIVE");
    const opp = await convertLead(ex, await createLead(ex, leadData(ex.id, { schoolName: "Kits Count School" })), { temperature: "WARM" });
    const base = { date: todayIST(), validityDays: 3, toLine: "The Director", schoolName: "Kits Count School" };
    const lines = (a: string | number, b: string | number) => [
      { description: "PG Kit", mrp: 2000, price: 1500, qty: a },
      { description: "NUR Kit", mrp: 2500, price: 1800, transport: 50, qty: b },
    ];
    await expect(createQuotation(ex, opp, { ...base, items: lines(40, "") })).rejects.toThrow(/number of kits on every line/);
    await expect(createQuotation(ex, opp, { ...base, items: lines(40, 2.5) })).rejects.toThrow(/whole number/);
    const id = await createQuotation(ex, opp, { ...base, items: lines("40", 30) });

    const [q] = (await oppDetail(ex, opp))!.quotations;
    // 40 × 1,500 + 30 × (1,800 + 50 transport) = 1,15,500.
    expect(q).toMatchObject({ itemQty: [40, 30], quoteValue: 115500 });
    expect((await quotationForEdit(ex, id)).items.map((i) => i.qty)).toEqual(["40", "30"]);
    const { pdf } = await quotationPdf(ex, id);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    if (process.env.R73_SAMPLE) writeFileSync(process.env.R73_SAMPLE, pdf);

    await markQuotationSent(ex, id, "download");
    const copy = await reviseQuotation(ex, id);
    expect((await db.quotationItem.findMany({ where: { quotationId: copy }, orderBy: { sortOrder: "asc" } })).map((i) => i.qty)).toEqual([40, 30]);

    // Without kits the total is just the prices added, and no quote value.
    await createQuotation(ex, opp, { ...base, items: lines("", "") });
    expect((await oppDetail(ex, opp))!.quotations.find((x) => !x.itemQty[0])).toMatchObject({ quoteValue: null });
  });
});
