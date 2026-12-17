// R70: school visits shared by the whole team. Anyone (except the production team) can find any school in the
// CRM by name, area or city, see who owns it and who visited it last, and log their own visit on it. The school
// keeps its owner, who gets a bell alert. Only the school's name, area, city, owner and visits are shown for
// schools that aren't yours: contact details and money stay behind the normal visibility rules.
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { LEAD_STATUS_LABEL, STAGE_LABEL, clientCode, leadCode, oppCode } from "@/lib/constants";
import { addDays, isDateStr, todayIST, type DateStr } from "@/lib/dates";
import { isProductionOnly, type SessionUser } from "@/lib/permissions";
import { clientScope, leadScope, oppScope } from "./access";
import { DomainError, NotFoundError } from "./errors";
import { getFeatures } from "./features";

export type SchoolKind = "Lead" | "Deal" | "Client";
export type SchoolHit = {
  /** "lead:<id>", "opp:<id>" or "client:<id>": what a visit is logged against. */
  key: string;
  kind: SchoolKind;
  code: string;
  schoolName: string;
  area: string | null;
  city: string;
  owner: string;
  mine: boolean;
  status: string;
  visits: number;
  lastVisit: { date: DateStr; by: string } | null;
  /** Who visited and how often, most first. */
  visitors: { name: string; count: number }[];
  /** Link to the school's page, only when the user may open it. */
  href: string | null;
};

async function assertVisits(user: SessionUser) {
  if (isProductionOnly(user.role)) throw new NotFoundError("Page");
  if (!(await getFeatures()).visits) throw new DomainError("School visits are switched off in Settings → Features.");
}

/** The records whose visits belong to one school: a client also has its deal and the lead before it. */
type Links = { leadIds: string[]; oppIds: string[]; clientIds: string[] };
const visitWhere = (l: Links): Prisma.ActivityWhereInput => ({
  type: "SITE_VISIT",
  OR: [{ leadId: { in: l.leadIds } }, { opportunityId: { in: l.oppIds } }, { clientId: { in: l.clientIds } }],
});

/** Finds schools across the whole company (leads, deals and clients) by school name, area or city. */
export async function schoolLookup(user: SessionUser, raw: string): Promise<SchoolHit[]> {
  await assertVisits(user);
  const q = (raw ?? "").trim();
  if (q.length < 2) return [];
  const like = { contains: q, mode: "insensitive" as const };
  const [clients, leads] = await Promise.all([
    db.client.findMany({
      where: { OR: [{ schoolName: like }, { area: like }, { city: like }] },
      select: {
        id: true,
        number: true,
        schoolName: true,
        area: true,
        city: true,
        status: true,
        ownerId: true,
        owner: { select: { name: true } },
        opportunity: { select: { id: true, leadId: true } },
      },
      orderBy: { schoolName: "asc" },
      take: 25,
    }),
    db.lead.findMany({
      where: { OR: [{ schoolName: like }, { area: like }, { city: like }] },
      select: {
        id: true,
        number: true,
        schoolName: true,
        area: true,
        city: true,
        status: true,
        assignedToId: true,
        assignedTo: { select: { name: true } },
        opportunities: {
          orderBy: { createdAt: "desc" },
          select: { id: true, number: true, stage: true, ownerId: true, owner: { select: { name: true } }, client: { select: { id: true } } },
        },
      },
      orderBy: { schoolName: "asc" },
      take: 25,
    }),
  ]);

  type Row = Omit<SchoolHit, "visits" | "lastVisit" | "visitors" | "href"> & { links: Links; id: string };
  const rows: Row[] = clients.map((c) => ({
    key: `client:${c.id}`,
    id: c.id,
    kind: "Client",
    code: clientCode(c.number),
    schoolName: c.schoolName,
    area: c.area,
    city: c.city,
    owner: c.owner.name,
    mine: c.ownerId === user.id,
    status: c.status === "ACTIVE" ? "Client" : "Client (onboarding)",
    links: { clientIds: [c.id], oppIds: [c.opportunity.id], leadIds: c.opportunity.leadId ? [c.opportunity.leadId] : [] },
  }));
  const clientIds = new Set(clients.map((c) => c.id));
  for (const l of leads) {
    const opp = l.opportunities[0];
    // A lead that became a client is listed once, as the client.
    if (l.opportunities.some((o) => o.client && clientIds.has(o.client.id))) continue;
    const won = l.opportunities.find((o) => o.client);
    if (won?.client) {
      const c = await db.client.findUnique({
        where: { id: won.client.id },
        select: { id: true, number: true, schoolName: true, area: true, city: true, status: true, ownerId: true, owner: { select: { name: true } } },
      });
      if (c) {
        clientIds.add(c.id);
        rows.push({
          key: `client:${c.id}`,
          id: c.id,
          kind: "Client",
          code: clientCode(c.number),
          schoolName: c.schoolName,
          area: c.area,
          city: c.city,
          owner: c.owner.name,
          mine: c.ownerId === user.id,
          status: c.status === "ACTIVE" ? "Client" : "Client (onboarding)",
          links: { clientIds: [c.id], oppIds: l.opportunities.map((o) => o.id), leadIds: [l.id] },
        });
        continue;
      }
    }
    if (l.status === "CONVERTED" && opp)
      rows.push({
        key: `opp:${opp.id}`,
        id: opp.id,
        kind: "Deal",
        code: oppCode(opp.number),
        schoolName: l.schoolName,
        area: l.area,
        city: l.city,
        owner: opp.owner.name,
        mine: opp.ownerId === user.id,
        status: `Deal · ${STAGE_LABEL[opp.stage]}`,
        links: { clientIds: [], oppIds: l.opportunities.map((o) => o.id), leadIds: [l.id] },
      });
    else
      rows.push({
        key: `lead:${l.id}`,
        id: l.id,
        kind: "Lead",
        code: leadCode(l.number),
        schoolName: l.schoolName,
        area: l.area,
        city: l.city,
        owner: l.assignedTo.name,
        mine: l.assignedToId === user.id,
        status: `Lead · ${LEAD_STATUS_LABEL[l.status]}`,
        links: { clientIds: [], oppIds: [], leadIds: [l.id] },
      });
  }
  const list = rows.slice(0, 30);

  const all: Links = { leadIds: list.flatMap((r) => r.links.leadIds), oppIds: list.flatMap((r) => r.links.oppIds), clientIds: list.flatMap((r) => r.links.clientIds) };
  const ids = (k: SchoolKind) => list.filter((r) => r.kind === k).map((r) => r.id);
  const [visits, seeLeads, seeOpps, seeClients] = await Promise.all([
    db.activity.findMany({
      where: visitWhere(all),
      orderBy: { occurredAt: "desc" },
      select: { occurredAt: true, leadId: true, opportunityId: true, clientId: true, by: { select: { name: true } } },
    }),
    db.lead.findMany({ where: { id: { in: ids("Lead") }, ...leadScope(user) }, select: { id: true } }),
    db.opportunity.findMany({ where: { id: { in: ids("Deal") }, ...oppScope(user) }, select: { id: true } }),
    db.client.findMany({ where: { id: { in: ids("Client") }, ...clientScope(user) }, select: { id: true } }),
  ]);
  const visible = new Set([...seeLeads, ...seeOpps, ...seeClients].map((x) => x.id));
  const href = (r: Row) => (!visible.has(r.id) ? null : r.kind === "Lead" ? `/leads/${r.id}` : r.kind === "Deal" ? `/pipeline?opp=${r.id}` : `/clients/${r.id}`);

  return list.map((r) => {
    const mine = visits.filter(
      (v) =>
        (v.leadId && r.links.leadIds.includes(v.leadId)) ||
        (v.opportunityId && r.links.oppIds.includes(v.opportunityId)) ||
        (v.clientId && r.links.clientIds.includes(v.clientId)),
    );
    const counts = new Map<string, number>();
    for (const v of mine) counts.set(v.by.name, (counts.get(v.by.name) ?? 0) + 1);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- links / id are internal
    const { links, id, ...rest } = r;
    return {
      ...rest,
      visits: mine.length,
      lastVisit: mine[0] ? { date: istDay(mine[0].occurredAt), by: mine[0].by.name } : null,
      visitors: [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      href: href(r),
    };
  });
}

/** The IST calendar day of a moment. */
const istDay = (d: Date): DateStr => new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10) as DateStr;

/** Logs a visit to any school in the CRM. The school keeps its owner; the owner sees it in the bell and the history. */
export async function logSchoolVisit(user: SessionUser, raw: { school?: string; date?: string; remarks?: string }) {
  await assertVisits(user);
  const [kind, id] = String(raw.school ?? "").split(":");
  const date = raw.date || todayIST();
  if (!isDateStr(date)) throw new DomainError("Enter the visit date.");
  if (date > todayIST()) throw new DomainError("The visit date can't be in the future.");
  if (date < addDays(todayIST(), -30)) throw new DomainError("Visits can be logged up to 30 days back.");
  const remarks = (raw.remarks ?? "").trim().slice(0, 2000) || null;
  // Today's visit keeps the actual time; an earlier day is noted at midday.
  const occurredAt = date === todayIST() ? new Date() : new Date(`${date}T12:00:00+05:30`);
  const data = { type: "SITE_VISIT" as const, subject: `School visit by ${user.name}`, summary: remarks, byId: user.id, occurredAt };
  if (kind === "lead") {
    const lead = await db.lead.findUnique({ where: { id }, select: { id: true, status: true } });
    if (!lead) throw new NotFoundError("School");
    await db.$transaction([
      db.activity.create({ data: { ...data, leadId: lead.id } }),
      ...(lead.status === "NEW" ? [db.lead.update({ where: { id: lead.id }, data: { status: "CONTACTED" } })] : []),
    ]);
  } else if (kind === "opp") {
    if (!(await db.opportunity.count({ where: { id } }))) throw new NotFoundError("School");
    await db.activity.create({ data: { ...data, opportunityId: id } });
  } else if (kind === "client") {
    if (!(await db.client.count({ where: { id } }))) throw new NotFoundError("School");
    await db.activity.create({ data: { ...data, clientId: id } });
  } else throw new DomainError("Choose the school you visited.");
}

export type VisitRow = { id: string; date: DateStr; at: string; schoolName: string; area: string | null; city: string; by: string; owner: string; remarks: string | null; href: string | null };

/** Every school visit in the company over the last few days (school, area, city, who visited, owner). */
export async function recentVisits(user: SessionUser, f: { days?: number; mine?: boolean } = {}): Promise<VisitRow[]> {
  await assertVisits(user);
  const days = [1, 7, 30].includes(Number(f.days)) ? Number(f.days) : 7;
  const from = new Date(`${addDays(todayIST(), 1 - days)}T00:00:00+05:30`);
  const rows = await db.activity.findMany({
    where: { type: "SITE_VISIT", occurredAt: { gte: from }, ...(f.mine ? { byId: user.id } : {}) },
    orderBy: { occurredAt: "desc" },
    take: 500,
    select: {
      id: true,
      occurredAt: true,
      summary: true,
      by: { select: { name: true } },
      lead: { select: { id: true, schoolName: true, area: true, city: true, assignedTo: { select: { name: true } } } },
      opportunity: { select: { id: true, schoolName: true, owner: { select: { name: true } }, lead: { select: { area: true, city: true } } } },
      client: { select: { id: true, schoolName: true, area: true, city: true, owner: { select: { name: true } } } },
    },
  });
  const [seeLeads, seeOpps, seeClients] = await Promise.all([
    db.lead.findMany({ where: { id: { in: rows.flatMap((r) => (r.lead ? [r.lead.id] : [])) }, ...leadScope(user) }, select: { id: true } }),
    db.opportunity.findMany({ where: { id: { in: rows.flatMap((r) => (r.opportunity ? [r.opportunity.id] : [])) }, ...oppScope(user) }, select: { id: true } }),
    db.client.findMany({ where: { id: { in: rows.flatMap((r) => (r.client ? [r.client.id] : [])) }, ...clientScope(user) }, select: { id: true } }),
  ]);
  const visible = new Set([...seeLeads, ...seeOpps, ...seeClients].map((x) => x.id));
  return rows.flatMap((r): VisitRow[] => {
    const base = { id: r.id, date: istDay(r.occurredAt), at: r.occurredAt.toISOString(), by: r.by.name, remarks: r.summary };
    if (r.client)
      return [{ ...base, schoolName: r.client.schoolName, area: r.client.area, city: r.client.city, owner: r.client.owner.name, href: visible.has(r.client.id) ? `/clients/${r.client.id}` : null }];
    if (r.opportunity)
      return [
        {
          ...base,
          schoolName: r.opportunity.schoolName,
          area: r.opportunity.lead?.area ?? null,
          city: r.opportunity.lead?.city ?? "",
          owner: r.opportunity.owner.name,
          href: visible.has(r.opportunity.id) ? `/pipeline?opp=${r.opportunity.id}` : null,
        },
      ];
    if (r.lead)
      return [{ ...base, schoolName: r.lead.schoolName, area: r.lead.area, city: r.lead.city, owner: r.lead.assignedTo.name, href: visible.has(r.lead.id) ? `/leads/${r.lead.id}` : null }];
    return [];
  });
}

/** Bell alerts for the owner: other people's visits to their schools in the last 3 days. */
export async function visitAlerts(user: SessionUser) {
  if (isProductionOnly(user.role) || !(await getFeatures()).visits) return [];
  const since = new Date(Date.now() - 3 * 86400e3);
  const rows = await db.activity.findMany({
    where: {
      type: "SITE_VISIT",
      occurredAt: { gte: since },
      byId: { not: user.id },
      OR: [{ lead: { assignedToId: user.id } }, { opportunity: { ownerId: user.id } }, { client: { ownerId: user.id } }],
    },
    orderBy: { occurredAt: "desc" },
    take: 10,
    select: {
      id: true,
      occurredAt: true,
      by: { select: { name: true } },
      lead: { select: { id: true, schoolName: true } },
      opportunity: { select: { id: true, schoolName: true } },
      client: { select: { id: true, schoolName: true } },
    },
  });
  return rows.map((r) => {
    const school = r.client?.schoolName ?? r.opportunity?.schoolName ?? r.lead?.schoolName ?? "";
    const href = r.client ? `/clients/${r.client.id}` : r.opportunity ? `/pipeline?opp=${r.opportunity.id}` : r.lead ? `/leads/${r.lead.id}` : "/visits";
    const day = istDay(r.occurredAt);
    return {
      key: `visit:${r.id}`,
      tone: "info" as const,
      icon: "pin" as const,
      text: `${r.by.name} visited your school ${school} (${day === todayIST() ? "today" : day.split("-").reverse().join("/")})`,
      href,
    };
  });
}
