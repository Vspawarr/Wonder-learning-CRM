// Optional features an Admin can switch on or off in Settings → Features.
// Switching one off hides it everywhere; data already entered is kept.

export const FEATURES = {
  advance: { label: "Advance payments & proforma invoice", hint: "Take advance on a sales order before invoicing; print a proforma invoice." },
  cheques: { label: "Cheque / PDC tracking", hint: "Cheque number, bank and date; In hand → Deposited → Cleared / Bounced. Counts as received when cleared." },
  creditNotes: { label: "Credit notes", hint: "Reduce an invoice (returns, discount, write-off) with a numbered credit note." },
  dispatch: { label: "Dispatch & delivery challan", hint: "Send kits in one or more lots with transporter details, challan PDF and proof of delivery." },
  renewals: { label: "Renewals (next financial year)", hint: "Create next financial year's renewal opportunities from this year's orders." },
  ageing: { label: "Outstanding ageing & forecast", hint: "Overdue amounts by 0–30, 31–60, 61–90, 90+ days and expected collections." },
  targets: { label: "Sales & collection targets", hint: "Monthly targets per salesperson, shown against achievement on the dashboard." },
  contacts: { label: "Several contacts per school", hint: "Owner, Principal, Accounts… choose who gets each message." },
  documents: { label: "Client documents", hint: "Keep agreements, GST certificate and other papers on the client page." },
  quoteExpiry: { label: "Quotation validity", hint: "Mark quotations Expired after their validity and book a follow-up before they expire." },
  paymentApproval: { label: "Payment approval by Accounts", hint: "Payments recorded by the team wait in Accounts; they count as received and get a receipt only after approval." },
  expenses: { label: "Expenses & advances", hint: "Team expense claims with bill photos, Accounts approval and reimbursement, advances to employees, company expenses." },
  companyAccounts: { label: "Company accounts", hint: "Money accounts (bank, cash, card), other money in / out, transfers, supplier bills, salaries, account books and the company finance overview." },
  transfers: { label: "Lead / client transfer with approval", hint: "Anyone can ask to move a lead or client to another salesperson; the Sales Head or Admin approves before it moves." },
  inventory: { label: "Inventory & production", hint: "Stock of every kit item and finished kit, production orders from received POs, stock going out on dispatch and coming back on returns." },
  marketing: { label: "Marketing material", hint: "A library of presentations, videos, animations, HTML files and PDFs to show and send to schools (big files as Google Drive links)." },
  autoReminders: {
    label: "Automatic WhatsApp payment reminders",
    hint: "Sends each school's payment reminder on WhatsApp by itself: 3 days before the due date, on the due date, then every 7 days while unpaid. Needs the company's WhatsApp Business API (Settings → WhatsApp reminders).",
    defaultOff: true,
  },
  portal: {
    label: "School portal",
    hint: "Schools sign in to their own portal (web and app) to see orders, delivery, invoices, documents and marketing material and to raise support requests. Each school's login is created on its client page → School portal.",
  },
  visits: {
    label: "Shared school visits",
    hint: "Anyone can look up any school (name, area, city) to see its owner and who visited it last, and log their own visit on it; the owner gets an alert.",
  },
  guide: { label: "How it works guide", hint: "A \"How it works\" page in the menu for everyone: the whole workflow and every button, step by step." },
} as const;

export type FeatureKey = keyof typeof FEATURES;
export type Features = Record<FeatureKey, boolean>;

/** New features start switched on, except those marked defaultOff (e.g. ones that need an outside account first). */
export const DEFAULT_FEATURES: Features = Object.fromEntries(Object.entries(FEATURES).map(([k, v]) => [k, !("defaultOff" in v && v.defaultOff)])) as Features;
