// 8 Dec requests: PO template payments must match the PO value; quotation value on the card; done to-dos hidden;
// client leads leave the lead list; school logo from the client's Documents.
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { poPaymentCheck } from "@/lib/po-check";
import { convertToClient } from "@/server/clients";
import { convertLead, createLead } from "@/server/leads";
import { moveOpportunity } from "@/server/opportunities";
import { leadsList } from "@/server/queries";
import { clientLogo, removeClientLogo, saveClientLogo } from "@/server/school-logo";
import { designSchoolLogo } from "@/server/marketing";
import { leadData, makeUser, resetData } from "./helpers";

describe("PO value and payments", () => {
  it("must match to the rupee", () => {
    expect(poPaymentCheck([3000, 2500], { kits: [10, 4], cheques: [{ amount: 20000 }, { amount: 20000 }] })).toMatchObject({ ok: true, value: 40000, paid: 40000 });
    expect(poPaymentCheck([3000], { kits: [10], cheques: [{ amount: 29999.5 }] }).ok).toBe(true);
    expect(poPaymentCheck([3000], { kits: [10], cheques: [{ amount: 25000 }, { amount: null }] })).toMatchObject({ ok: false, error: expect.stringMatching(/₹5,000 short/) });
    expect(poPaymentCheck([3000], { kits: [null], cheques: [] })).toMatchObject({ ok: false, error: expect.stringMatching(/number of kits/) });
  });
});

describe("leads that became clients, and the school logo", () => {
  beforeEach(resetData);

  it("a client's lead leaves the lead list (still under Converted); one logo upload reaches every place", async () => {
    const ex = await makeUser("SALES_EXECUTIVE");
    const leadId = await createLead(ex, leadData(ex.id, { schoolName: "Becomes Client" }));
    await createLead(ex, leadData(ex.id, { schoolName: "Still A Lead" }));
    const opp = await convertLead(ex, leadId, { temperature: "WARM" });
    const names = async (status?: string) => (await leadsList(ex, { status })).map((l) => l.schoolName).sort();
    // A deal (not yet a client) is still listed under All.
    expect(await names()).toEqual(["Becomes Client", "Still A Lead"]);
    await moveOpportunity(ex, opp, { stage: "WON" });
    const clientId = await convertToClient(ex, opp);
    expect(await names()).toEqual(["Still A Lead"]);
    expect(await names("Converted")).toEqual(["Becomes Client"]);

    await saveClientLogo(ex, clientId, { name: "logo.png", type: "image/png", bytes: new Uint8Array([1, 2, 3]) });
    expect((await clientLogo(ex, clientId))?.fileName).toBe("logo.png");
    // Same logo for the designer, from the lead or the client.
    expect(await designSchoolLogo(ex, `client:${clientId}`)).toBe("data:image/png;base64,AQID");
    expect(await designSchoolLogo(ex, `lead:${leadId}`)).toBe("data:image/png;base64,AQID");
    await expect(saveClientLogo(ex, clientId, { name: "x.gif", type: "image/gif", bytes: new Uint8Array([1]) })).rejects.toThrow(/PNG or JPG/);
    const other = await makeUser("SALES_EXECUTIVE");
    await expect(saveClientLogo(other, clientId, { name: "logo.png", type: "image/png", bytes: new Uint8Array([1]) })).rejects.toThrow(/not found/);
    await removeClientLogo(ex, clientId);
    expect(await clientLogo(ex, clientId)).toBeNull();
    expect(await db.schoolLogo.count()).toBe(0);
  });
});
