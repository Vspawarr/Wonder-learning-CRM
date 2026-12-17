"use server";

// Thin server-action layer: authenticate, call the domain service, revalidate.
// All rules and access checks live in src/server/*.
import { revalidatePath } from "next/cache";
import * as transfers from "@/server/transfers";
import { signIn, signOut } from "@/auth";
import { AuthError } from "next-auth";
import type { SessionUser } from "@/lib/permissions";
import { requireUser } from "@/server/session";
import { DomainError } from "@/server/errors";
import * as leads from "@/server/leads";
import * as opps from "@/server/opportunities";
import * as tasks from "@/server/tasks";
import * as activities from "@/server/activities";
import * as settings from "@/server/settings";
import * as clients from "@/server/clients";
import * as quotes from "@/server/quotation/service";
import * as fin from "@/server/finance/service";
import * as features from "@/server/features";
import * as po from "@/server/finance/po";
import * as dispatch from "@/server/finance/dispatch";
import * as material from "@/server/finance/material";
import * as marketing from "@/server/marketing";
import * as reminders from "@/server/finance/reminders";
import * as portalAdmin from "@/server/portal/admin";
import * as inventory from "@/server/inventory";
import * as files from "@/server/files";
import * as contacts from "@/server/contacts";
import * as renewals from "@/server/renewals";
import * as targets from "@/server/targets";
import * as search from "@/server/search";
import * as visits from "@/server/visits";
import * as documents from "@/server/documents";
import * as school from "@/server/school";
import * as expenses from "@/server/expenses";
import * as company from "@/server/company";
import * as books from "@/server/company-books";
import { contentSchema, resetQuotationContent, saveQuotationContent } from "@/server/quotation/content";
import { canManageSettings } from "@/lib/permissions";
import { parse } from "@/server/validation";
import { lockMessage, requestPasswordReset as requestReset, resetPassword as doReset } from "@/server/password";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { YEAR_COOKIE } from "@/lib/fy";
import { shareLinkFor, type ShareKind } from "@/server/share-links";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

async function run<T>(fn: (u: SessionUser) => Promise<T>): Promise<ActionResult<T>> {
  const user = await requireUser();
  try {
    const data = await fn(user);
    revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (e) {
    if (e instanceof DomainError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/* top bar (read-only, so no revalidate) */
export const globalSearch = async (q: string) => search.globalSearch(await requireUser(), q);
export const attentionAlerts = async () => search.attentionAlerts(await requireUser());

/* auth */
export async function login(_: string | null, form: FormData): Promise<string | null> {
  try {
    await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      // Choose the financial year first (R31).
      redirectTo: "/year",
    });
    return null;
  } catch (e) {
    if (e instanceof AuthError)
      return (await lockMessage(String(form.get("email") ?? ""))) ?? "Email or password is incorrect, or the account is inactive.";
    throw e; // redirect on success
  }
}

/** Public: emails a reset link (if email is set up). */
export async function requestPasswordReset(_: unknown, form: FormData): Promise<{ done: boolean; emailReady: boolean } | null> {
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  try {
    const r = await requestReset(String(form.get("email") ?? ""), origin);
    return { done: true, emailReady: r.sent };
  } catch (e) {
    console.error(e);
    return { done: true, emailReady: true };
  }
}

/** Public: sets a new password from a reset link. */
export async function resetPassword(token: string, password: string): Promise<ActionResult> {
  try {
    await doReset(token, password);
    return { ok: true };
  } catch (e) {
    if (e instanceof DomainError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

/** Accounts (R36): approve or reject a payment recorded by the team. */
export async function approvePayment(id: string, intoAccountId?: string | null) {
  return run((u) => fin.approvePayment(u, id, intoAccountId));
}
export async function rejectPayment(id: string, data: unknown) {
  return run((u) => fin.rejectPayment(u, id, data));
}

/** Expenses (R37). Adding one (with bills) goes through /api/expenses. */
export async function deleteExpense(id: string) {
  return run((u) => expenses.deleteExpense(u, id));
}
export async function approveExpense(id: string) {
  return run((u) => expenses.approveExpense(u, id));
}
export async function rejectExpense(id: string, data: unknown) {
  return run((u) => expenses.rejectExpense(u, id, data));
}
export async function reimburseExpenses(userId: string, data: unknown) {
  return run((u) => expenses.reimburseExpenses(u, userId, data));
}
export async function recordEmployeeAdvance(data: unknown) {
  return run((u) => expenses.recordAdvance(u, data));
}
export async function deleteEmployeeAdvance(id: string) {
  return run((u) => expenses.deleteAdvance(u, id));
}

/** Company accounts (R39). Bills and money entries with files go through /api/company/…. */
export async function saveMoneyAccount(id: string | null, data: unknown) {
  return run((u) => company.saveAccount(u, id, data));
}
export async function createTransfer(data: unknown) {
  return run((u) => company.createTransfer(u, data));
}
export async function deleteTransfer(id: string) {
  return run((u) => company.deleteTransfer(u, id));
}
export async function deleteCompanyEntry(id: string) {
  return run((u) => company.deleteEntry(u, id));
}
export async function payBill(id: string, data: unknown) {
  return run((u) => company.payBill(u, id, data));
}
export async function deleteBillPayment(id: string) {
  return run((u) => company.deleteBillPayment(u, id));
}
export async function deleteBill(id: string) {
  return run((u) => company.deleteBill(u, id));
}
export async function createSalary(data: unknown) {
  return run((u) => company.createSalary(u, data));
}
export async function deleteSalary(id: string) {
  return run((u) => company.deleteSalary(u, id));
}
export async function decideSpend(kind: "bill" | "salary" | "entry", id: string, data: unknown) {
  return run((u) => company.decide(u, kind, id, data));
}
export async function reassignMovement(key: string, accountId: string | null) {
  return run((u) => books.reassign(u, key, accountId));
}
export async function toggleBookMatch(key: string) {
  return run((u) => books.toggleMatch(u, key));
}

/** Correct a school's details from a lead or opportunity; saved on every record of the school (R35). */
export async function editSchool(ref: { leadId: string } | { opportunityId: string }, data: unknown) {
  return run((u) => school.editSchool(u, ref, data));
}

/** Remembers the chosen financial year ("2026" or "all") on this device and opens the CRM. */
export async function chooseYear(form: FormData) {
  await requireUser();
  const v = String(form.get("year") ?? "");
  const next = String(form.get("next") ?? "");
  if (v === "all" || /^20\d\d$/.test(v)) {
    (await cookies()).set(YEAR_COOKIE, v, { path: "/", maxAge: 60 * 60 * 24 * 400, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
  }
  revalidatePath("/", "layout");
  // Straight after login there is no "next": show today's to-dos first (R45).
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/today");
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}

export async function changePassword(current: string, next: string) {
  return run((u) => settings.changeOwnPassword(u, current, next));
}

/* school visits (R70) */
export const schoolLookup = async (q: string) => run((u) => visits.schoolLookup(u, q));
export const logSchoolVisit = async (data: { school: string; date: string; remarks: string }) => run((u) => visits.logSchoolVisit(u, data));

/* leads */
export const findDuplicateLeads = async (data: { schoolName?: string; mobile?: string; city?: string; excludeLeadId?: string }) =>
  run((u) => leads.findDuplicateLeads(u, data));
export const createLead = async (data: unknown) => run((u) => leads.createLead(u, data));
export const updateLead = async (id: string, data: unknown) => run((u) => leads.updateLead(u, id, data));
export const disqualifyLead = async (id: string, data: unknown) => run((u) => leads.disqualifyLead(u, id, data));

export const convertLead = async (id: string, data: unknown) => run((u) => leads.convertLead(u, id, data));

/* opportunities */
export const updateOpportunity = async (id: string, data: unknown) => run((u) => opps.updateOpportunity(u, id, data));
export const moveOpportunity = async (id: string, data: unknown) => run((u) => opps.moveOpportunity(u, id, data));

/* clients */
export const convertToClient = async (opportunityId: string) => run((u) => clients.convertToClient(u, opportunityId));
export const updateClient = async (id: string, data: unknown) => run((u) => clients.updateClient(u, id, data));
export const saveContact = async (clientId: string, id: string | null, data: unknown) => run((u) => contacts.saveContact(u, clientId, id, data));
export const deleteContact = async (id: string) => run((u) => contacts.deleteContact(u, id));
export const createRenewals = async (clientId?: string) => run((u) => renewals.createRenewals(u, clientId));
export const completeOnboarding = async (id: string) => run((u) => clients.completeOnboarding(u, id));

/* quotations */
export const quotationDefaults = async (parent: string | quotes.QuoteParent) => run((u) => quotes.quotationDefaults(u, parent));
export const quotationForEdit = async (id: string) => run((u) => quotes.quotationForEdit(u, id));
export const createQuotation = async (parent: string | quotes.QuoteParent, data: unknown) => run((u) => quotes.createQuotation(u, parent, data));
export const updateQuotation = async (id: string, data: unknown) => run((u) => quotes.updateQuotation(u, id, data));
export const deleteQuotation = async (id: string) => run((u) => quotes.deleteQuotation(u, id));
export const reviseQuotation = async (id: string) => run((u) => quotes.reviseQuotation(u, id));
export const markQuotationSent = async (id: string, via: "download" | "whatsapp") =>
  run((u) => quotes.markQuotationSent(u, id, via === "whatsapp" ? "whatsapp" : "download"));
export const emailQuotation = async (id: string, data: unknown) => run((u) => quotes.emailQuotation(u, id, data));
export const saveQuotationSettings = async (data: unknown) =>
  run(async (u) => {
    if (!canManageSettings(u.role)) throw new DomainError("Only a Director or Admin can change the quotation text.");
    await saveQuotationContent(u.id, parse(contentSchema, data));
  });
export const saveDocumentSettings = async (data: unknown) =>
  run(async (u) => {
    if (!canManageSettings(u.role)) throw new DomainError("Only a Director or Admin can change document settings.");
    await documents.saveDocumentSettings(u.id, data);
  });
export const resetQuotationSettings = async () =>
  run(async (u) => {
    if (!canManageSettings(u.role)) throw new DomainError("Only a Director or Admin can change the quotation text.");
    await resetQuotationContent();
  });

/* sales orders, invoices & payments */
export const orderableQuotations = async (clientId: string) => run((u) => fin.orderableQuotations(u, clientId));
export const salesOrderDefaults = async (clientId: string, quotationId: string | null) =>
  run((u) => fin.salesOrderDefaults(u, clientId, quotationId));
export const salesOrderForEdit = async (id: string) => run((u) => fin.salesOrderForEdit(u, id));
export const createSalesOrder = async (clientId: string, data: unknown) => run((u) => fin.createSalesOrder(u, clientId, data));
export const updateSalesOrder = async (id: string, data: unknown) => run((u) => fin.updateSalesOrder(u, id, data));
export const setPurchaseOrder = async (salesOrderId: string, data: unknown) => run((u) => po.setPurchaseOrder(u, salesOrderId, data));
/** Labels the PO template form needs (Settings → Documents). */
export const poTemplateSetup = async () => {
  await requireUser();
  const d = await documents.getDocumentSettings();
  return { customise: d.poCustomise, shippingTerms: d.poShippingTerms };
};
/** The quoted kits' checklists for the PO template window (read only). */
export const poTemplateKits = async (quotationId: string) => po.poTemplateKits(await requireUser(), quotationId);
export const receivePo = async (quotationId: string, data: unknown) => run((u) => po.receivePo(u, quotationId, data));
export const savePoTemplate = async (quotationId: string, data: unknown) => run((u) => po.savePoTemplate(u, quotationId, data));
/** R48: the private link to a proforma, challan or credit note PDF, for WhatsApp (read only). */
export const docShareLink = async (kind: ShareKind, id: string): Promise<ActionResult<string>> => {
  const u = await requireUser();
  try {
    return { ok: true, data: await shareLinkFor(u, kind, id) };
  } catch (e) {
    return { ok: false, error: e instanceof DomainError ? e.message : "Couldn't make the link. Please try again." };
  }
};
export const createDispatch = async (salesOrderId: string, data: unknown) => run((u) => dispatch.createDispatch(u, salesOrderId, data));
export const markDispatchReceived = async (id: string, date: string) => run((u) => dispatch.markDispatchReceived(u, id, date));
export const deleteDispatch = async (id: string) => run((u) => dispatch.deleteDispatch(u, id));
export const reportMaterialIssue = async (salesOrderId: string, data: unknown) => run((u) => material.reportIssue(u, salesOrderId, data));
export const sendMaterialReplacement = async (id: string, data: unknown) => run((u) => material.sendReplacement(u, id, data));
export const refundMaterialIssue = async (id: string, data: unknown) => run((u) => material.refundIssue(u, id, data));
export const closeMaterialIssue = async (id: string, note: string) => run((u) => material.closeIssue(u, id, note));
export const deleteClientFile = async (id: string) => run((u) => files.deleteClientFile(u, id));
export const markDelivered = async (id: string, date: string) => run((u) => fin.markDelivered(u, id, date));
export const cancelSalesOrder = async (id: string) => run((u) => fin.cancelSalesOrder(u, id));
export const invoiceDefaults = async (salesOrderId: string) => run((u) => fin.invoiceDefaults(u, salesOrderId));
export const createInvoice = async (salesOrderId: string, data: unknown) => run((u) => fin.createInvoice(u, salesOrderId, data));
export const cancelInvoice = async (id: string) => run((u) => fin.cancelInvoice(u, id));
export const recordPayment = async (invoiceId: string, data: unknown) => run((u) => fin.recordPayment(u, invoiceId, data));
export const logReceiptShared = async (paymentId: string) => run((u) => fin.logReceiptShared(u, paymentId));
export const emailReceipt = async (paymentId: string, data: unknown) => run((u) => fin.emailReceipt(u, paymentId, data));
export const recordAdvance = async (salesOrderId: string, data: unknown) => run((u) => fin.recordAdvance(u, salesOrderId, data));
export const setChequeStatus = async (paymentId: string, status: "DEPOSITED" | "CLEARED" | "BOUNCED") =>
  run((u) => fin.setChequeStatus(u, paymentId, status));
export const createCreditNote = async (invoiceId: string, data: unknown) => run((u) => fin.createCreditNote(u, invoiceId, data));
export const deleteCreditNote = async (id: string) => run((u) => fin.deleteCreditNote(u, id));
export const deletePayment = async (id: string) => run((u) => fin.deletePayment(u, id));
export const logInvoiceWhatsApp = async (id: string, kind: "invoice" | "reminder") =>
  run(async (u) => (kind === "reminder" ? fin.logReminder(u, id, "whatsapp") : fin.logInvoiceShared(u, id)));
export const emailInvoice = async (id: string, data: unknown, kind: "invoice" | "reminder") =>
  run((u) => fin.emailInvoice(u, id, data, kind === "reminder" ? "reminder" : "invoice"));

/* tasks & activity */
export const createTask = async (data: unknown) => run((u) => tasks.createTask(u, data));
export const postponeTask = async (id: string, data: unknown) => run((u) => tasks.postponeTask(u, id, data));
export const cancelTask = async (id: string, data: unknown) => run((u) => tasks.cancelTask(u, id, data));
export const completeTask = async (id: string, data: unknown) => run((u) => tasks.completeTask(u, id, data));
export const logActivity = async (data: unknown) => run((u) => activities.logActivity(u, data));

/* settings */
export const saveTargets = async (month: string, rows: unknown) => run((u) => targets.saveTargets(u, month, rows));
export const setFeature = async (key: string, on: boolean) => run((u) => features.setFeature(u, key, on));
export const createUser = async (data: unknown) => run((u) => settings.createUser(u, data));
export const openWorkOf = async (userId: string) =>
  run(async (u) => {
    if (!canManageSettings(u.role) && u.role !== "SALES_HEAD") throw new DomainError("Not allowed.");
    return settings.openWorkOf(userId);
  });
export const handOverWork = async (fromId: string, toId: string) => run((u) => settings.handOverWork(u, fromId, toId));
export const updateUser = async (id: string, data: unknown) => run((u) => settings.updateUser(u, id, data));
export const deleteProduct = async (id: string) => run((u) => settings.deleteProduct(u, id));
export const saveProduct = async (id: string | null, data: unknown) => run((u) => settings.saveProduct(u, id, data));
export const addState = async (data: unknown) => run((u) => settings.addState(u, data));
export const setStateActive = async (id: string, active: boolean) => run((u) => settings.setStateActive(u, id, active));
export const addCity = async (data: unknown) => run((u) => settings.addCity(u, data));
export const setCityActive = async (id: string, active: boolean) => run((u) => settings.setCityActive(u, id, active));
export const deleteCity = async (id: string) => run((u) => settings.deleteCity(u, id));

export async function removeClient(id: string, reason: string) {
  return run((u) => clients.removeClient(u, id, reason));
}

/* ---------- lead / client transfers (R43) ---------- */

export async function requestTransfer(data: unknown) {
  return run((u) => transfers.requestTransfer(u, data));
}
export async function decideTransfer(id: string, data: unknown) {
  return run((u) => transfers.decideTransfer(u, id, data));
}
export async function cancelTransfer(id: string) {
  return run((u) => transfers.cancelTransfer(u, id));
}

/** Bell: mark notifications read / unread (R45). */
export async function markAlerts(keys: string[], read: boolean) {
  return run((u) => search.markAlerts(u, keys, read));
}

// R53: marketing material (files are uploaded through /api/marketing).
export const addMarketingLink = async (data: unknown) => run((u) => marketing.addMarketingLink(u, data));
export const updateMarketing = async (id: string, data: unknown) => run((u) => marketing.updateMarketing(u, id, data));
export const deleteMarketing = async (id: string) => run((u) => marketing.deleteMarketing(u, id));
export const setClientAutoReminders = async (clientId: string, on: boolean) => run((u) => reminders.setClientAutoReminders(u, clientId, on));
export const sendTestReminder = async (mobile: string) =>
  run(async (u) => reminders.sendTestReminder(u, mobile, `${(await headers()).get("x-forwarded-proto") ?? "https"}://${(await headers()).get("host")}`));
/* R64: school portal access (CRM side) */
export const setPortalSettings = async (clientId: string, data: unknown) => run((u) => portalAdmin.setPortalSettings(u, clientId, data));
export const createSchoolLogin = async (clientId: string, data: unknown) => run((u) => portalAdmin.createSchoolLogin(u, clientId, data));
export const resetPortalPassword = async (id: string) => run((u) => portalAdmin.resetPortalPassword(u, id));
export const setPortalUserActive = async (id: string, active: boolean) => run((u) => portalAdmin.setPortalUserActive(u, id, active));
export const answerSupport = async (id: string, data: unknown) => run((u) => portalAdmin.answerSupport(u, id, data));
export const designSchoolLogo = async (key: string) => marketing.designSchoolLogo(await requireUser(), key);

// R54: inventory and production.
export const adjustStock = async (data: unknown) => run((u) => inventory.adjustStock(u, data));
export const setReorderLevel = async (id: string, level: number | null) => run((u) => inventory.setReorderLevel(u, id, level));
export const makeProductionOrder = async (salesOrderId: string) => run((u) => inventory.makeProductionOrder(u, salesOrderId));
export const completeProduction = async (id: string, data: unknown) => run((u) => inventory.completeProduction(u, id, data));
export async function productionReadyPlan(id: string) {
  const u = await requireUser();
  return inventory.readyPlan(u, id);
}
export const setProductionStatus = async (id: string, to: "IN_PRODUCTION" | "READY" | "CANCELLED" | "UNDO_READY") => run((u) => inventory.setProductionStatus(u, id, to));
/** What can leave or come back for a material problem: the kit and its items (read only). */
export async function materialStockChoices(salesOrderItemId: string) {
  await requireUser();
  return inventory.stockChoices(salesOrderItemId);
}
