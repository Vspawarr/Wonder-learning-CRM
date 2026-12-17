// R70: shared school visits: anyone looks up any school, sees its owner and visits, and logs a visit on it.
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { addDays, todayIST } from "@/lib/dates";
import { convertLead, createLead } from "@/server/leads";
import { moveOpportunity } from "@/server/opportunities";
import { convertToClient } from "@/server/clients";
import { logSchoolVisit, recentVisits, schoolLookup, visitAlerts } from "@/server/visits";
import { buildReport } from "@/server/reports";
import { leadData, makeUser, resetData } from "./helpers";

describe("shared school visits", () => {
  beforeEach(resetData);

  it("another salesperson finds the school, sees the owner and logs a visit; the owner is told", async () => {
    const a = await makeUser("SALES_EXECUTIVE");
    const b = await makeUser("SALES_EXECUTIVE");
    const leadId = await createLead(a, leadData(a.id, { schoolName: "Sunrise Kids Academy", area: "Baner", city: "Pune" }));
    await db.lead.update({ where: { id: leadId }, data: { status: "NEW" } });

    // B can't open A's lead, but the lookup (by area) shows it with A as owner.
    const [hit] = await schoolLookup(b, "baner");
    expect(hit).toMatchObject({ kind: "Lead", schoolName: "Sunrise Kids Academy", owner: a.name, mine: false, href: null, visits: 0, lastVisit: null });
    expect((await schoolLookup(a, "sunrise"))[0]).toMatchObject({ mine: true, href: `/leads/${leadId}` });
    expect(await schoolLookup(b, "x")).toEqual([]);

    await logSchoolVisit(b, { school: hit.key, remarks: "Met the principal" });
    const lead = await db.lead.findUniqueOrThrow({ where: { id: leadId }, include: { activities: true } });
    expect(lead.assignedToId).toBe(a.id); // stays A's school
    expect(lead.status).toBe("CONTACTED");
    expect(lead.activities.find((x) => x.type === "SITE_VISIT")).toMatchObject({ byId: b.id, summary: "Met the principal" });

    const [after] = await schoolLookup(a, "sunrise");
    expect(after).toMatchObject({ visits: 1, lastVisit: { date: todayIST(), by: b.name }, visitors: [{ name: b.name, count: 1 }] });
    expect((await visitAlerts(a)).map((x) => x.text)).toEqual([`${b.name} visited your school Sunrise Kids Academy (today)`]);
    expect(await visitAlerts(b)).toEqual([]);
    const recent = await recentVisits(b, { days: 1 });
    expect(recent).toMatchObject([{ schoolName: "Sunrise Kids Academy", area: "Baner", city: "Pune", by: b.name, owner: a.name, href: null }]);
    expect((await buildReport(b, "visits", { days: "1" })).sections[0].rows).toHaveLength(1);

    await expect(logSchoolVisit(b, { school: hit.key, date: addDays(todayIST(), 1) })).rejects.toThrow(/future/);
    await expect(logSchoolVisit(b, { school: "lead:nope" })).rejects.toThrow(/not found/i);
    await expect(schoolLookup(await makeUser("PRODUCTION"), "sunrise")).rejects.toThrow();
  });

  it("a school that became a deal or a client is listed once, with all its visits", async () => {
    const a = await makeUser("SALES_EXECUTIVE");
    const b = await makeUser("SALES_EXECUTIVE");
    const leadId = await createLead(a, leadData(a.id, { schoolName: "Bright Future School", area: "Kothrud" }));
    await logSchoolVisit(b, { school: `lead:${leadId}` });
    const opp = await convertLead(a, leadId, { temperature: "WARM" });
    let hits = await schoolLookup(b, "bright future");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "Deal", key: `opp:${opp}`, visits: 1 });
    await logSchoolVisit(b, { school: hits[0].key });
    await moveOpportunity(a, opp, { stage: "WON" });
    const clientId = await convertToClient(a, opp);
    hits = await schoolLookup(b, "kothrud");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ kind: "Client", key: `client:${clientId}`, visits: 2, owner: a.name });
  });
});
