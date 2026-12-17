# Wonder Learning CRM

Sales CRM for Wonder Learning India: users & roles, leads (with Excel upload), opportunities
(list + pipeline board), quotations, clients, purchase orders, sales orders, dispatch, invoices,
payments & receipts, outstanding, ledger, To-do, dashboard with sections, PDF/Excel exports and an
Android app.

Flow: Lead → Opportunity (Category Hot/Warm at the start; Cold possible later) → Quotation → Won → Client → PO → Sales order →
Dispatch → Invoice → Payments.

**Project documents (requirements, rules, status, change log, templates): see [`docs/`](docs/README.md).**

Next.js 16 (App Router) · TypeScript · PostgreSQL + Prisma 7 · Auth.js (email/password) · Tailwind 4.

## Local setup

```bash
cp .env.example .env    # set AUTH_SECRET (npx auth secret) and the SEED_PASSWORD_* values
npm install             # also generates the Prisma client
npm run db:up           # Postgres 16 via docker compose
npx prisma migrate dev  # create tables
npm run db:seed         # 7 products (no prices yet) + the initial team
npm run dev             # http://localhost:3000
```

The seed creates the team listed in `prisma/seed-users.ts` with their initial
password from `.env`, and the product catalogue without prices. It creates no
sample leads or opportunities, and re-running it never overwrites existing rows.

## Roles

| Role | Sees | Also |
|---|---|---|
| Director | All sales data | Manages users (incl. Directors), products, states/cities, settings, money corrections |
| Admin | All sales data | Manages users, products, states/cities, settings, money corrections |
| Sales Head | All sales data | Manages products and prices, targets, money corrections; can assign work to anyone in sales |
| Sales Manager | **Only their own** leads, opportunities and tasks | Can only assign work to themselves |
| Sales Executive | **Only their own** leads, opportunities and tasks | Can only assign work to themselves |

Visibility rules live in one place, `src/server/access.ts`; every query and
action goes through it.

## Code map

- `prisma/schema.prisma` — data model. Master lists (sources, designations, publications,
  follow-up types, competitors, lost reasons, states) are text columns validated against
  `src/lib/constants.ts`, so editing a list needs no migration.
- `src/server/` — business rules (`leads.ts`, `opportunities.ts`, `clients.ts`, `tasks.ts`,
  `activities.ts`, `settings.ts`), validation (`validation.ts`), read models (`queries.ts`, `dashboard.ts`).
- `src/app/actions.ts` — server actions: authenticate, call a service, revalidate.
- `src/app/(app)/` — screens: dashboard (sections in `src/lib/dashboard-sections.ts`), leads, opportunities, pipeline, To-do, clients, outstanding, ledger, settings. `top-bar.tsx` is the search / "+ Add" / alerts bell (`src/server/search.ts`).
- `src/server/locations.ts` — states and cities (managed in Settings → Locations); the only list behind the form, the Excel template and the upload.
- `src/server/lead-excel/` — bulk lead upload: `columns.ts` (the template's columns, built from `src/lib/constants.ts`), `template.ts` (generated on each download), `import.ts` (re-checks every row, then uses `createLead`).
- `src/server/quotation/` — quotations: `service.ts` (drafts, numbering QUO/YYYY/MM/NNN, send/revise, email), `pdf.tsx` (3-page PDF in the Wonder Learning format), `content.ts` (standard text, edited in Settings → Quotation). `src/server/mailer.ts` sends email once SMTP_* is set (see DEPLOY.md).
- `src/server/finance/` — after-sale money for clients: `service.ts` (sales orders SO/…, invoices INV/…, instalment payments with receipts RCPT/… (PDF, link `/r/<token>`), collection follow-ups, reminders, share link `/i/<token>`), `money.ts` (totals, GST per line, Unpaid / Partially paid / Paid / Overdue rules), `invoice-pdf.tsx` (provisional layout until the business's invoice sample is matched). Screens: client page sections and `/outstanding`.
- `src/server/finance/po.ts`, `po-pdf.tsx`: purchase orders: the PO template in the client's PO format (details saved on the quotation, numbers PO/2627/N), PO number/date on sales orders and the uploaded signed PO (stored in the database, 4 MB max).
- `src/lib/kits.ts`: the One Box 2027-28 class kits and support services (R69) used to seed new databases (earlier lists: `kits-2026.ts`, `kits-old.ts`); `src/server/products/checklist*.tsx?`: the kit checklist PDF. `src/server/documents.ts`: Settings → Documents (PO/receipt texts, receipt/PO starting numbers); `src/lib/fy.ts`: financial-year helpers. Receipts (`finance/receipt-pdf.tsx`) follow the client's receipt format, numbered N/26-27.
- `src/app/(app)/admin/docs/`: Settings → Project documents, which renders `docs/*.md` inside the CRM.
- `src/server/finance/ledger.ts`: the client ledger, built from invoices (debit) and payments (credit), by financial year (April–March) or custom dates, for one client or all. `payment-ledger.ts` / `payment-ledger-pdf.tsx`: one client's ledger PDF in the owner's School Payment Ledger format (R67).
- `src/lib/features.ts` + `src/server/features.ts`: optional features switched on/off in Settings → Features (advance & proforma, cheques, credit notes, dispatch, renewals, ageing, targets, contacts, documents, quotation validity). Client components read them with `useApp()` (`src/components/app-context.tsx`).
- `src/server/finance/dispatch.ts` (+ `challan-pdf.tsx`): dispatch in lots with delivery challans DC/…; `src/server/files.ts`: client documents and proof of delivery; `src/server/contacts.ts`: extra contacts; `src/server/renewals.ts`: academic-year renewals; `src/server/targets.ts`: monthly targets; `src/server/password.ts`: login lock and forgot password.
- Money rules: payments count as received only when `RECEIVED` or `CLEARED` (cheques in hand/deposited are "pending"); credit notes reduce an invoice's balance; advances (payments on a sales order) attach to its invoice when it's created.
- `src/server/reports/`: PDF and Excel exports. `index.ts` defines each screen's report with the same filters and access as the screen; `render.ts`/`pdf.tsx` draw them. Route: `/api/export/<report>?format=pdf|xlsx`.
- `android/`: the Android app (APK), which opens the live site and works online only. See `android/README.md`. The public `/download-app` page serves `public/downloads/wonder-crm.apk`.
- `src/components/date-input.tsx` — every date field; always DD/MM/YYYY regardless of browser language. `src/components/date-range.tsx` — the From – to filter (?from=&to=).
- `src/app/(app)/guide/` + `docs/WORKFLOW.md`: the "How it works" page (feature `guide`); `src/components/markdown-doc.tsx` renders docs inside the CRM.
- Accounts (R36): `approvePayment` / `rejectPayment` / `approvalQueue` in `src/server/finance/service.ts`, page `src/app/(app)/accounts/`; `Payment.approval` (PENDING / APPROVED / REJECTED); only approved payments count (`COUNTED_WHERE`, `receivedOf`) and get a receipt number; `canApprovePayments` in `src/lib/permissions.ts`.
- Expenses (R37): `src/server/expenses.ts` (claims, approval, pay back, advances, balances), upload `/api/expenses`, pages `src/app/(app)/expenses/` and `src/app/(app)/accounts/expenses/`; models `Expense`, `ExpenseFile`, `EmployeeAdvance`; lists in `src/lib/constants.ts` (EXPENSE_*).
- Company accounts (R39): `src/server/company.ts` (money accounts, approvals, other money in / out, transfers, bills + payments, salaries), `src/server/company-books.ts` (`movements` = every rupee from every source, balances, account book, finance overview), `src/server/money-accounts.ts` (default account by mode); uploads `/api/company/bills`, `/api/company/entries`; pages `src/app/(app)/accounts/{finance,bills,salaries,books}/` with forms in `accounts/company-client.tsx`; exports `src/server/reports/company.ts`; models `MoneyAccount`, `CompanyEntry`, `AccountTransfer`, `Bill`, `BillPayment`, `SalaryPayment`, `BookMatch`; `canManageCompanyAccounts`.
- School visits (R70): `src/server/visits.ts` (company-wide school lookup with limited fields, log a visit on any school, recent visits, owner alerts), page `src/app/(app)/visits/`.
- Notifications (R45): `attentionAlerts` / `upcomingReminders` / `markAlerts` in `src/server/search.ts` (keys + `NotificationRead`), bell in `src/app/(app)/top-bar.tsx` (polls every minute), today's to-dos page `src/app/today/page.tsx` (after `chooseYear`).
- Transfers (R43): `src/server/transfers.ts` (request / approve / reject / withdraw, model `OwnerTransfer`), `src/components/transfer.tsx`, page `src/app/(app)/transfers/`; `canApproveTransfers`. Remove client: `removeClient` in `src/server/clients.ts`. WhatsApp with PDF: `src/components/whatsapp-share.tsx` (+ Android `ShareProvider` and the `WonderApp.shareFile` bridge).
- R66: PO payment check `src/lib/po-check.ts` (used in `src/server/finance/po.ts` and the PO template window), client logo `/api/clients/[id]/logo` + Documents tab card.
- R65: Claude skill for brand PowerPoint decks `.claude/skills/wonderlearning-pptx/` (theme script `scripts/wl_theme.js`, logo in `assets/`).
- R64: school portal: logins `PortalUser` (sign-in `src/server/portal/signin.ts`, provider "portal" in `src/auth.ts`, pages helper `src/server/portal/auth.ts`), CRM side `src/server/portal/admin.ts` + client tab `src/app/(app)/clients/[id]/portal.tsx`, school side `src/server/portal/school.ts` + pages `src/app/portal/`, files `src/app/api/portal/`; lists `src/lib/portal.ts`.
- R63: automatic WhatsApp payment reminders `src/server/finance/reminders.ts`, Cloud API `src/server/whatsapp.ts`, daily run `src/app/api/cron/payment-reminders/` (`vercel.json`), page `src/app/(app)/admin/reminders/`; setup `docs/WHATSAPP_SETUP.md`.
- R62: version reload `src/components/version-watch.tsx` + `/api/version`; phone redirect to the viewer in `src/auth.ts`.
- R62: file viewer `src/app/view/` (PDF.js, worker in `public/pdfjs/`), link rule `src/components/preview-links.tsx` + `src/lib/file-preview.ts`.
- R61: backup / restore `src/server/backup.ts`, page `src/app/(app)/admin/backup/`, `/api/admin/backup`, `scripts/backup.ts`, `scripts/restore-backup.ts`; guide `docs/DISASTER_RECOVERY.md`.
- R60: former staff (`User.formerStaff`, visibility in `src/server/access.ts`); old records upload `src/server/lead-excel/old-records.ts` (called from `import.ts`), DSR converter `scripts/dsr-to-old-records.mjs`.
- R58: book covers `src/lib/designs/book-covers.ts`, pictures `public/designs/covers/`; R59 offline file `public/tools/book-cover-designer.html` (entry `standalone-covers.tsx`, same build script).
- R57: design tools `src/lib/designs/` (templates `id-cards.ts`, `designer.tsx`, PNG/PDF/share `export.ts`), Marketing → Tools `src/app/(app)/marketing/tools.tsx`, standalone file `public/tools/id-card-designer.html` built by `scripts/designer-html.mjs` (`npm run designer:build`).
- R56: order tracker `src/server/tracker.ts`, page `src/app/(app)/tracker/`, export `tracker` in `src/server/reports/index.ts`.
- R54: inventory & production `src/server/inventory.ts` (models `StockItem`, `StockMove`, `ProductionOrder`, `ProductionLine`; hooks in `createSalesOrder`, `createDispatch`, material problems), page `src/app/(app)/inventory/`, exports `src/server/reports/inventory.ts`; role `PRODUCTION` (only Inventory, enforced in `src/auth.ts`).
- R53: outstanding pie `outstandingByClient` + `Pie` (`src/components/ui.tsx`); districts `prisma/data/india-districts.txt` (+ migration); marketing library `src/server/marketing.ts`, `src/app/(app)/marketing/`, routes `api/marketing`, `/m/[token]`; mandatory documents `docProgress` in `src/server/documents.ts`; material problems `src/server/finance/material.ts` (model `MaterialIssue`, replacement dispatches `isReplacement`), UI in `clients/[id]/dispatch.tsx`.
- R52: brand theme: tokens in `src/app/globals.css` (purple + puzzle colours, `.rainbow`), Quicksand headings (`src/app/layout.tsx`), sign-in page `src/app/login/page.tsx` with `src/components/puzzle-art.tsx`.
- R51: school logo on the PO template: `src/server/school-logo.ts` (model `SchoolLogo`, on lead + client), route `src/app/api/quotations/[id]/school-logo/`, `SchoolLogoField` in `pipeline/quotations.tsx`, drawn in `po-pdf.tsx`.
- R50: Convert to PO / received PO on the quotation: `receivePo`, `saveQuotationPoFile` in `src/server/finance/po.ts`, route `src/app/api/quotations/[id]/received-po/`, `ConvertToPoModal` / `ReceivedPoModal` in `pipeline/quotations.tsx`; sales orders only from received POs (`orderableQuotations`).
- R49: quotation page 2 shows only the quoted kits: `kitPages` in `src/server/quotation/pdf.tsx`, data from `quotationKitLines` (`pdfData` in `src/server/quotation/service.ts`).
- R48: WhatsApp for proforma / challan / credit note: `src/components/send-doc.tsx`, signed public links `src/server/share-links.ts` + route `src/app/d/[token]/`. PO checklist ticks: `poPages` / `poTemplateKits` in `src/server/finance/po.ts`, `PoChecklistPicker` in `pipeline/quotations.tsx`. City delete: `deleteCity` in `src/server/settings.ts`; auto-add on upload: `ensureCity` in `src/server/locations.ts`.
- `src/server/school.ts`: one school's details kept the same on lead, opportunities, client and draft quotations (`syncSchool`, `editSchool`); form in `src/components/school-details.tsx`.
- `src/server/year.ts` + `src/app/year/`: the financial year chosen after login (cookie `wl_fy`, "2026" or "all"); pages pass `selectedRange()` into the list queries (`leadsInYear`, `oppsInYear`, `clientsList` year standing, `outstandingList`), exports get it as `?fy=`.
- `src/lib/kit-custom.ts` — a kit per quotation (compulsory items, ticked optional add-ons, R68 `linePricing`: fixed MRP, selling, rock bottom) and its price/label/checklist; support services in `src/lib/kits.ts` (`SUPPORT_SERVICE_CATEGORY`); `src/lib/quotation-text.ts` reads kit contents with item prices. Quotation lines keep a hidden `transport` inside the price.
- `src/app/(app)/tasks/calendar.tsx` + `src/lib/calendar.ts` — the To-do calendar (month / week).
- `docs/PRICING.md` — the client's price list as loaded and the open questions about it.

## Tests

```bash
npm test         # unit + integration tests against TEST_DATABASE_URL (a throwaway DB)
npm run lint
npm run typecheck
```

## Extending in later phases

- **Clients / onboarding / orders**: `Client` already exists (created by `convertToClient` in
  `src/server/clients.ts`), and `Task`/`Activity` link to it. Fuller onboarding, agreements and
  orders hang off `Client`.
- **Printed material**: `Product.type = MATERIAL`; `OpportunityItem` already carries qty and price.
- **More roles**: add to the `Role` enum and decide their visibility in `src/lib/permissions.ts`.
