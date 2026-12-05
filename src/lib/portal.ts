// R64: the school / parent portal. Lists shared by the CRM (where access is given) and the portal itself.

/** What a school can be allowed to see in its portal (Client.portalSections), in menu order. */
export const PORTAL_SECTIONS = {
  orders: { label: "Orders & delivery", hint: "PO, sales order, production, dispatch / challans, delivery" },
  accounts: { label: "Invoices & payments", hint: "Invoices, receipts, quotations, amount due" },
  documents: { label: "Documents", hint: "Agreements, POs and other files kept for the school" },
  marketing: { label: "Marketing material", hint: "Presentations, brochures, videos; ID card and book cover designers" },
  support: { label: "Support", hint: "Raise a request (material problem, order, invoice, other) and see the answer" },
} as const;
export type PortalSection = keyof typeof PORTAL_SECTIONS;
export const ALL_PORTAL_SECTIONS = Object.keys(PORTAL_SECTIONS) as PortalSection[];

export const PORTAL_KIND_LABEL = { SCHOOL_ADMIN: "School login", TEACHER: "Teacher", PARENT: "Parent" } as const;

export const SUPPORT_CATEGORIES = ["Material problem (short / damaged / wrong)", "Order or delivery", "Invoice or payment", "Content / books", "Login or portal", "Other"] as const;

export const SUPPORT_STATUS_LABEL = { OPEN: "Open", ANSWERED: "Answered", CLOSED: "Closed" } as const;
