// R64 (phase A): school portal: logins given from the CRM, school sees only its own records, support requests.
import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { addDays, todayIST } from "@/lib/dates";
import { setFeature } from "@/server/features";
import { convertToClient } from "@/server/clients";
import { createInvoice, createSalesOrder } from "@/server/finance/service";
import { convertLead, createLead } from "@/server/leads";
import { moveOpportunity } from "@/server/opportunities";
import { answerSupport, createSchoolLogin, loginFor, newPassword, portalInfo, resetPortalPassword, setPortalSettings, setPortalUserActive } from "@/server/portal/admin";
import type { PortalMe } from "@/server/portal/auth";
import { portalSignIn } from "@/server/portal/signin";
import { changePortalPassword, portalAccounts, portalDocuments, portalFile, portalOrders, raiseSupportRequest } from "@/server/portal/school";
import { leadData, makeUser, resetData } from "./helpers";

const today = todayIST();
let head: Awaited<ReturnType<typeof makeUser>>, ex: Awaited<ReturnType<typeof makeUser>>;

async function school(name: string, mobile: string) {
  const opp = await convertLead(ex, await createLead(ex, leadData(ex.id, { schoolName: name, mobile })), { temperature: "WARM" });
  await moveOpportunity(ex, opp, { stage: "WON" });
  return convertToClient(ex, opp);
}

/** What requirePortal gives a page (built here without a browser session). */
async function meFor(id: string): Promise<PortalMe> {
  const u = await db.portalUser.findUniqueOrThrow({ where: { id }, include: { client: { include: { owner: true } } } });
  return {
    id: u.id,
    name: u.name,
    kind: u.kind,
    login: u.login,
    mustChangePassword: u.mustChangePassword,
    client: { id: u.clientId, schoolName: u.client.schoolName, city: u.client.city, sections: u.client.portalSections as never, hasLogo: false, owner: { name: u.client.owner.name, mobile: null } },
  };
}

beforeEach(async () => {
  await resetData();
  await db.appSetting.upsert({ where: { key: "features" }, create: { key: "features", value: { paymentApproval: false } }, update: { value: { paymentApproval: false } } });
  head = await makeUser("SALES_HEAD", "Viren Head");
  ex = await makeUser("SALES_EXECUTIVE", "Asha Exec");
});

describe("logins from the CRM", () => {
  it("login IDs and passwords", () => {
    expect(loginFor("Sunshine Kids Preschool", 104)).toBe("sunshinekids.104");
    expect(loginFor("The Little Stars Play School", 7)).toBe("littlestars.7");
    expect(newPassword()).toMatch(/^[A-Z][a-z]{4}-[2-9]{4}$/);
  });

  it("only Admin / Director / Sales Head give access; a school signs in only while its portal is on", async () => {
    const a = await school("Sunshine Kids Preschool", "9822012345");
    await expect(createSchoolLogin(ex, a, { name: "Owner" })).rejects.toThrow(/Only Admin, Director or Sales Head/);
    const { login, password } = await createSchoolLogin(head, a, { name: "Meena Owner", mobile: "9822012345" });
    const u = await db.portalUser.findUniqueOrThrow({ where: { login } });
    expect(u).toMatchObject({ kind: "SCHOOL_ADMIN", mustChangePassword: true, mobile: "9822012345" });
    expect(await bcrypt.compare(password, u.passwordHash)).toBe(true);

    // Portal off (default): no sign-in.
    expect(await portalSignIn({ login, password })).toBeNull();
    await setPortalSettings(head, a, { enabled: true, sections: ["orders", "accounts", "support"] });
    expect(await portalSignIn({ login: login.toUpperCase(), password })).toBe(u.id);
    expect(await portalSignIn({ login: "98220 12345", password })).toBe(u.id);
    // Feature off, login off: no sign-in.
    const admin = await makeUser("ADMIN");
    await setFeature(admin, "portal", false);
    expect(await portalSignIn({ login, password })).toBeNull();
    await setFeature(admin, "portal", true);
    await setPortalUserActive(head, u.id, false);
    expect(await portalSignIn({ login, password })).toBeNull();
    await setPortalUserActive(head, u.id, true);

    // 5 wrong passwords lock it for 15 minutes, even with the right one.
    for (let i = 0; i < 5; i++) expect(await portalSignIn({ login, password: "wrong" })).toBeNull();
    expect(await portalSignIn({ login, password })).toBeNull();
    // A reset unlocks it, with a new password to change at first sign-in.
    const r = await resetPortalPassword(head, u.id);
    expect(await portalSignIn({ login, password: r.password })).toBe(u.id);
    expect(await portalSignIn({ login, password })).toBeNull();

    const info = await portalInfo(head, a);
    expect(info).toMatchObject({ enabled: true, sections: ["orders", "accounts", "support"], manage: true });
    expect((await portalInfo(ex, a)).manage).toBe(false);
  });
});

describe("what a school sees", () => {
  it("only its own invoices, orders and documents", async () => {
    const a = await school("School A", "9822012345");
    const b = await school("School B", "9822054321");
    for (const c of [a, b]) {
      const so = await createSalesOrder(ex, c, { date: today, items: [{ description: "LKG Kit", qty: 2, price: 1000, gstRate: 0 }] });
      await createInvoice(ex, so, { date: today, dueDate: addDays(today, 10) });
      await db.clientFile.create({ data: { clientId: c, category: "Agreement", title: `Agreement ${c}`, fileName: "a.pdf", contentType: "application/pdf", size: 3, data: Buffer.from("pdf"), uploadedById: ex.id } });
    }
    await setPortalSettings(head, a, { enabled: true, sections: ["orders", "accounts", "documents", "support"] });
    const { login } = await createSchoolLogin(head, a, { name: "A Owner" });
    const me = await meFor((await db.portalUser.findUniqueOrThrow({ where: { login } })).id);

    const acc = await portalAccounts(me);
    expect(acc.invoices).toHaveLength(1);
    expect(acc.invoices[0].link).toMatch(/^\/i\//);
    expect((await portalOrders(me, true)).every((r) => r.client.id === a)).toBe(true);
    expect((await portalOrders(me, true)).length).toBe(1);
    const docs = await portalDocuments(me);
    expect(docs.map((d) => d.title)).toEqual([`Agreement ${a}`]);
    const other = await db.clientFile.findFirstOrThrow({ where: { clientId: b } });
    await expect(portalFile(me, other.id)).rejects.toThrow(/not found/i);
  });

  it("support request: a to-do for the salesperson, answered from the CRM", async () => {
    const a = await school("School A", "9822012345");
    await setPortalSettings(head, a, { enabled: true, sections: ["support"] });
    const { login } = await createSchoolLogin(head, a, { name: "A Owner" });
    const me = await meFor((await db.portalUser.findUniqueOrThrow({ where: { login } })).id);
    await expect(raiseSupportRequest(me, { category: "Other", subject: "x", message: "y" })).rejects.toThrow();
    const n = await raiseSupportRequest(me, { category: "Order or delivery", subject: "5 bags short", message: "LKG bags short in the last delivery" });
    const task = await db.task.findFirstOrThrow({ where: { clientId: a, title: { startsWith: `Support request #${n}` } } });
    expect(task).toMatchObject({ assigneeId: ex.id, status: "OPEN", priority: "HIGH" });
    const r = await db.supportRequest.findFirstOrThrow();
    await expect(answerSupport(ex, r.id, { status: "ANSWERED", reply: "" })).rejects.toThrow(/Write the answer/);
    await answerSupport(ex, r.id, { status: "ANSWERED", reply: "Sending 5 bags tomorrow." });
    expect(await db.supportRequest.findFirstOrThrow()).toMatchObject({ status: "ANSWERED", reply: "Sending 5 bags tomorrow.", answeredById: ex.id });
    expect((await db.task.findUniqueOrThrow({ where: { id: task.id } })).status).toBe("DONE");
  });

  it("changing the password", async () => {
    const a = await school("School A", "9822012345");
    await setPortalSettings(head, a, { enabled: true, sections: [] });
    const { login, password } = await createSchoolLogin(head, a, { name: "A Owner" });
    const me = await meFor((await db.portalUser.findUniqueOrThrow({ where: { login } })).id);
    await expect(changePortalPassword(me, { current: "nope", next: "NewPass#2026", again: "NewPass#2026" })).rejects.toThrow(/current password/);
    await expect(changePortalPassword(me, { current: password, next: "short", again: "short" })).rejects.toThrow(/at least 8/);
    await expect(changePortalPassword(me, { current: password, next: "NewPass#2026", again: "Other#2026" })).rejects.toThrow(/don't match/);
    await changePortalPassword(me, { current: password, next: "NewPass#2026", again: "NewPass#2026" });
    expect(await db.portalUser.findUniqueOrThrow({ where: { login } })).toMatchObject({ mustChangePassword: false });
    expect(await portalSignIn({ login, password: "NewPass#2026" })).toBeTruthy();
  });
});
