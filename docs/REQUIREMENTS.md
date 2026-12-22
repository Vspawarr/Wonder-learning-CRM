# Client requirements log

Every request from the owner (and, through the owner, from Wonder Learning), in the order it was made,
with what was decided and where it lives. **Add new requests at the bottom** and keep the status column
current. Plain language first; file paths are for developers.

Status: ✅ done · 🟡 partly done / provisional · ⏳ waiting on the client · ❌ dropped

> Never copy passwords, database addresses or other secrets into this file. They live only in Vercel
> (Settings → Environment Variables) and in the owner's own notes.

---

## R1. Phase 1 brief: Sales & Leads (30 Sep 2026)

Source: the owner's original brief plus the prototype `wonder-learning-crm.html` (design and behaviour
reference, not copied). Build only Sales & Leads first; make it easy to extend to clients, orders,
invoices, print press and services later.

| # | Requirement | Status | Notes / where |
|---|---|---|---|
| 1.1 | Stack: Next.js + TypeScript, PostgreSQL + Prisma, login with email/password, Tailwind matching the prototype's look | ✅ | `package.json`, `src/app/globals.css` (prototype colour tokens) |
| 1.2 | Roles with role-based visibility (salesperson sees only their own; managers/director see all) | ✅ | Changed later, see R3/R4. `src/server/access.ts`, `src/lib/permissions.ts` |
| 1.3 | Leads with the prototype's "New lead" fields, lists from the prototype, State → City dependent | ✅ | Fields changed later, see R8. `src/app/(app)/leads/lead-form.tsx` |
| 1.4 | Disqualify a lead with a reason (LOST list) | ✅ | `disqualifyLead` in `src/server/leads.ts` |
| 1.5 | Opportunities separate from leads; stages Interested → Demo Scheduled → Proposal Sent → Negotiation → Won / Lost; probability per stage (20/35/55/75/100/0) | ✅ | `src/server/opportunities.ts`, `STAGE_PROBABILITY` in `src/lib/constants.ts` |
| 1.6 | Lost needs reason + remarks (competitor optional); Won and Lost are final | ✅ | |
| 1.7 | Follow-up tasks auto-created when a lead is saved, when a deal moves to Proposal/Negotiation, on conversion | ✅ | `src/server/tasks.ts`, `src/server/leads.ts` |
| 1.8 | Screens: login, dashboard, leads list, lead page, pipeline board (drag + Stage dropdown), follow-ups | ✅ | `src/app/(app)/*` |
| 1.9 | Show the database design first and wait for approval | ✅ | Approved 30 Sep |
| 1.10 | **No fictional sample data.** Only real master lists are seeded | ✅ | `prisma/seed.ts` |
| 1.11 | **No passwords in the code.** First passwords come from environment variables | ✅ | `prisma/seed-users.ts` (reads `SEED_PASSWORD_*`) |

## R2. The real team (30 Sep)

| Person | Role | Login email |
|---|---|---|
| Gautami Varma | Admin | admin@wonderlearning.in |
| Viren Dogra | Sales Head | virend@wonderlearning.in |
| Rohan Jayde | Sales Manager | rj@wonderlearning.in |
| Vinay Choure | Sales Manager | vinay.wonderlearning@gmail.com |
| Harshal Jadhav | Sales Manager | harshal.wonderlearning@gmail.com |

✅ Seeded by `prisma/seed-users.ts`. More people (Sales Executives) are added in the app: Settings → Users.

## R3. Sales Head sees everyone (30 Sep)

"Sales head should Viren should see everyone's leads not Rohan." ✅ Sales Head, Admin and Director see all
sales data; Sales Managers and Sales Executives see only their own.

## R4. Sales Head manages products (30 Sep)

"Also products access to Viren as well." ✅ `canManageProducts` = Director, Admin, Sales Head.

## R5. Deployment for a non-developer (30 Sep)

✅ Free Vercel (website) + Neon (database, Singapore). Plain-language steps in `DEPLOY.md`.
Live address: **wonder-learning-crm.vercel.app**. Pushing to branch `claude/kind-pasteur-jpzqm5` deploys
automatically. Vercel "Deployment Protection" must be off so testers don't need a Vercel login.

## R6. Bug: typing made forms jump to the top (30 Sep)

✅ Fixed in every form (New lead, Log interaction, Opportunity, Tasks). Modals keep focus while typing.

## R7. Mobile (1 Oct)

"First we will fix it on web … after that for every phase consider mobile layout as well." ✅ Rule recorded
in `CLAUDE.md`: every screen must work at desktop and phone width (~390px). The Phase 1 mobile backlog is done.

## R8. Lead form changes from the client's document "Current_publication.docx" (1 Oct)

| Change | Status |
|---|---|
| Current Publication/Curriculum becomes free text | ✅ |
| Remove "Interested in" and "Remarks" from the lead | ✅ |
| Rename Temperature → Category (later moved to the opportunity, see R16.1) | ✅ |
| All dates shown DD/MM/YYYY | ✅ (`src/components/date-input.tsx`) |
| New follow-up types: Call, WhatsApp/Message, Email, School Visit, Online Demo | ✅ |
| A lead saved as **Qualified** becomes an opportunity automatically | ✅ |
| An **Opportunities** list page (besides the board) | ✅ |
| **Convert to client** on a Won deal, with onboarding (Onboarding → Active) | ✅ |

## R9. Bulk lead upload via Excel (1 Oct)

✅ "Download template" and "Upload leads" on the Leads screen. Full rules in
[DOWNLOADS_AND_TEMPLATES.md](DOWNLOADS_AND_TEMPLATES.md#lead-excel-template). Key points:
- The template is generated fresh on every download (never a stored file), with hard dropdowns, a
  dependent City list, Assigned To from active users, a Read me tab and an example row.
- The upload re-checks every row, skips duplicates (same school name + mobile), and reports every
  skipped row with its reason.
- **One source of truth:** the form, the template and the upload read the same lists
  (`src/lib/constants.ts`; states/cities from Settings → Locations).

## R10. States and cities managed by Admin (1 Oct)

"Allow admin to add city or state and it should reflect in Excel template and form." ✅ Settings → Locations.

## R11. Quotations (1 Oct)

Client's format: `Quotation_Format.pdf` (3 pages). ✅
- "Create quotation" on an opportunity (and later on a client); product list; **MRP and Price typed by hand**,
  no fixed price, **no discount column**; ₹ symbol.
- Send by Download, WhatsApp (link) or Email (once email is set up). Sending moves the deal to Proposal Sent.
- Pages 2–3 are standard text, editable in Settings → Quotation.
- Numbering QUO/YYYY/MM/NNN.

## R12. After onboarding: orders and money (1 Oct)

"Sales order, invoice, payment received, partial payment, outstanding, reminder of outstanding." ✅
Owner's answers that shaped it:
- GST: "GST is 0% for educational product, still you can keep." GST % is per line. 🟡 **Invoice layout is
  provisional until the client sends their invoice sample.**
- Payments: customers pay in several instalments; a school can have several orders and quotations.
- Reminders: in follow-ups, one-click WhatsApp and email buttons.
- Who: also the client's salesperson.

## R13. Moving to the client's own domain later (1 Oct)

Answered: **Option A** keep Vercel and add the client's domain (simplest, see `DEPLOY.md` step 5).
**Option B** move to the client's own server (VPS). The whole project is in GitHub, so it can be
transferred either way. ⏳ Decide after the ~15-day trial.

## R14. Android app, strictly online (1 Oct)

✅ "Download app" button (sidebar and `/download-app`), APK in `public/downloads/wonder-crm.apk`.
The app opens the live site, never caches, and shows "No internet" when offline. See `android/README.md`.

## R15. Products, convert buttons, receipts (1 Oct)

| Request | Status |
|---|---|
| Add and delete products (admins) | ✅ Settings → Products |
| "Convert to opportunity" on the lead page, in the leads list, and after logging an interaction | ✅ |
| Payment receipt (PDF) with send options (WhatsApp / email / download) | ✅ RCPT/YYYY/MM/NNN |

## R16. Batch of 10 (1 Oct)

| # | Request (owner's words, shortened) | Status | Notes |
|---|---|---|---|
| 1 | Remove Hot/Warm/Cold from the lead; choose it when converting; it belongs to the opportunity | ✅ | Stored as `Opportunity.temperature`, shown as "Category" |
| 2 | PO upload; the same PO number on sales order and invoice | ✅ | See R17 |
| 3 | Partial payment → "next payment promise date" that shows in follow-ups | ✅ | |
| 4 | To-do for every user: scheduled items + own items (internal meeting, document preparation…), Done / Postpone / Cancel | ✅ | Menu "To-do" |
| 5 | Ledger tab, one client or all clients, like a standard CRM | ✅ | Menu "Ledger" |
| 6 | PDF and Excel export wherever there is a report | ✅ | Rule in `CLAUDE.md` |
| 7 | Templates and custom quotation samples will be provided by the client | ⏳ | |
| 8 | Number ranges for PO, quotation, sales order "all in sync" | 🟡 | Today: QUO/SO/INV/RCPT/PI/CN/DC per month. ⏳ Waiting for the client's preferred formats |
| 9 | "Standard CRM but with our requirements only" | ✅ | Guiding rule |
| 10 | When creating a sales order, show the quotation's creation time (H:M:S AM/PM) | ✅ | |

## R17. PO template (1 Oct)

"Our clients don't have a standard PO … create PO template button … they sign and seal and send back …
upload PO button and PO number while creating sales order." ✅
- **Send PO template:** a PO form in the school's name from a sent quotation (blank PO number/date,
  signature and seal boxes). WhatsApp link or download.
- **Upload signed PO:** PO number + file, creates the sales order. PO number prints on the invoice.
- Made a visible two-step box on the client page after "PO template is not added".

## R18. Real logo (1 Oct)

✅ Wonder Learning logo from the client's templates replaces the placeholder (`public/brand/wonder-logo.png`).

## R19. CRM expert QC (1 Oct) and "fix A and B, keep it simple, make them switchable" (1 Oct)

Review list and outcome:

**A. Fix before go-live**
| # | Item | Status |
|---|---|---|
| A1 | Edit client details; change the assigned salesperson | ✅ |
| A2 | Only Admin / Sales Head / Director can cancel invoices, delete payments, make credit notes, clear/bounce cheques | ✅ |
| A3 | Duplicate warning on New lead (same mobile, or same school in the same city) | ✅ |
| A4 | Lock after 5 wrong passwords (15 min); Forgot password | ✅ (reset email needs email set up) |
| A5 | Hand over all of a leaving person's work in one step (Settings → Users) | ✅ |
| A6 | Switch on email (needs the client's email account details) | ⏳ |
| A7 | Phone fixes (pipeline width, duplicate title, lead header wrap) | ✅ |
| A8 | Paid hosting before real money data (Vercel Pro, Neon with longer backups) | ⏳ owner's decision |

**B. Missing for the business.** All built ✅ and each can be switched off in **Settings → Features**:
B1 advance + proforma invoice · B2 cheque/PDC tracking · B3 credit notes · B4 dispatch + delivery challan +
proof of delivery · B5 academic-year renewals · B6 outstanding ageing + collection forecast · B7 sales &
collection targets · B8 several contacts per school (payments contact) · B9 client documents ·
B10 quotation validity / expired. ❌ Not done (optional, not requested): manager approval for low prices.

**C. Later ideas (not started):** morning summary message; automatic lead capture (website, Facebook,
IndiaMART); WhatsApp Business API; To-do calendar view; "untouched 15+ days" list; change history;
an Accounts role; full GST invoice fields (with the invoice template). The global search box from C
was built in R22.

## R20. Lead feedback with screenshots (1 Oct)

| # | Request | Status |
|---|---|---|
| 1 | Lead date and time; newest first; sort control | ✅ "Added" column; sort: Newest / Oldest / Next follow-up |
| 2 | "Assigned to", not "Owner", wherever it means the salesperson | ✅ Screens and all exports. "Owner" stays only for the school's owner ("Owner / contact person") |
| 3 | Bigger "All leads" back link | ✅ |
| 4 | Contact details in the empty space on the lead page | ✅ |
| 5 | (point 5 came through empty) | ⏳ ask the owner |

## R21. "Buttons are not clickable in mobile view" (1 Oct)

✅ Full phone tap test (every button, Admin and Exec). Real-phone causes fixed: pop-ups are bottom sheets
sized to the visible screen; no keyboard pop-up on open; whole page scrolls on phones; 16px fields (no iPhone
zoom); calendar icon opens the phone's date picker; pipeline cards don't block scrolling; "Change a field to
save" hint on greyed Save buttons. ⏳ If anyone still sees it, get the screen, button, phone model and
whether it was the browser or the app.

## R22. Make the UI look like the prototype (1 Oct)

"The client is not happy with our UI … without changing anything make UI better." ✅ Same features, new look:
top bar with search, "+ Add" and alerts bell; coloured lifecycle strip on the dashboard; period buttons;
client page with header card, % collected ring, summary strip and tabs; lighter row buttons.

## R23. Clear test data before client testing (1 Oct) → then remove the button (1 Oct)

✅ Data typed during testing was cleared on the live site by the owner (logins, products, states/cities,
quotation template and feature switches kept; numbering restarted). ✅ The "Clear test data" page was then
removed so it can't be pressed by accident.

## R24. Dashboard section buttons (1 Oct)

"Buttons like sales, finance, management, service … click one or multiple and see that data only." ✅
**Show:** All · Sales · Finance · Team & management · Service & delivery. Several can be picked, the choice
is remembered on that device, and the PDF/Excel export follows it. `src/lib/dashboard-sections.ts`.

## R25. Keep documentation and templates up to date (2 Oct)

"Maintain every document … client requirement, our push and commit … so you'll not go through every chat
every time … always maintain every download, upload and template as per updated development." ✅
- This `docs/` folder. Update it in the same commit as the change (rule in `CLAUDE.md`).
- Lead template fixed: the category column is now "Opportunity Category (if Qualified)", required only for
  Qualified rows (the upload enforces it, like the form); clearer notes; corrected example row.
- Dashboard export follows the chosen sections.
- Checklist for every download/upload: [DOWNLOADS_AND_TEMPLATES.md](DOWNLOADS_AND_TEMPLATES.md).

## R26. Project documents in the deployment too (3 Oct)

"Push requirement file and all md files in git or in our deployment." ✅ They are in GitHub (`docs/`), and now
also readable inside the live CRM: **Settings → Project documents** (Director / Admin), with tabs for Status,
Requirements, Business rules, Downloads & templates, Change log and Going online. `src/app/(app)/admin/docs/`.

## R27. The client's own templates and kit-wise products (3 Oct)

Owner shared three files: `WLI_Checklist_2025-26.pdf` (kit contents per class), `Payment_Receipt_MSMPS…pdf`
(their receipt 117/26-27) and `PO-_Caring_Hood_Preschool.pdf` (their PO/2526/92). "New templates update this if
exists replace with this new one … products kit wise analyse this and check where to fix this remove our sample
products if needed."

| Change | Status | Notes |
|---|---|---|
| Products are now one **student kit per class**: Play Group (₹2,360), Nursery (₹2,760), LKG / Jr. KG (₹2,975), UKG / Sr. KG (₹3,175), GST 0% | ✅ | Prices taken from the Caring Hood PO as starting values; change in Settings → Products. `src/lib/kits.ts` |
| Each kit stores its **contents** from the checklist (Common Kit 19 objects, Academic Kit, optional subjects, Resource Kits) and its colour | ✅ | Editable in Settings → Products ("## Group \| subtitle", one item per line) |
| 7 **optional add-ons** from the quotation's Optional list (Hindi Swar / Vyanjan / Shabad Gyan / Matra Gyan TB & NB, Cursive Text Book, Phonics Reader, Nursery Practice Notebooks) | ✅ | No price yet ⏳ |
| The 7 sample services (Curriculum License … Branding Support) **removed** | ✅ | One-time migration `20261009090000_class_kits`; only removed where the name was still the sample's, so products the team added are kept |
| **Kit checklist PDF** in the client's layout (one coloured A4 page per class) | ✅ | Settings → Products / Documents; sent with the PO template on WhatsApp (`/q/<token>/checklist`) |
| **Receipt** replaced with the client's format: logo + office address (Chh. Sambhajinagar), Received From, amount in words, on account of, paid by (cheque no., bank, date), Total PO Value / Payment Received / Balance Due, signatory Mr. Viren Dogra | ✅ | Signature is printed as the name only, not a signature image (see STATUS) |
| Receipt numbers like their book: **117/26-27** (running through the financial year), with a "next receipt number" setting to continue from their book | ✅ | Settings → Documents → PO template, receipt & numbering |
| **PO template** replaced with the client's PO format: academic year, PO No., seller (Pune office) and buyer blocks, requisitioner, expected delivery, ship via, shipping terms, kits demanded / supplied, rate, amount, remarks, Material Exclude → Refer Checklist, terms, advance cheque/DD table, customisation YES/NO, bank account details, signature boxes, executive contact line | ✅ | The details are filled in the "Send PO template" window and saved with the quotation |
| PO numbers **PO/2627/93** style, given by the CRM when the PO template is first saved, with a "next PO number" setting; **Upload signed PO** then fills in the PO number, kits and delivery date | ✅ | |
| All these texts (addresses, bank, terms, customisation list, signatory) editable in **Settings → Documents** | ✅ | |

## R28. Price list, lead quotations, Social Media, pipeline, filters, calendar (3 Oct)

Owner shared `Pric_list.xlsx` and `cost_for_nursery.xlsx`: "Analyse this 02 excel file go through every sheet
it has. Items and price will be done; if any conflict make list and give me we will confirm with client. Also
we should make available quotation/create quotation button in lead as well if it doesn't converted in
opportunity, cause some schools ask quotation in first attempt. Also in lead source Facebook, Instagram and
all social media platform merge as Social media. Make pipeline tab vertical or should able to look in single
frame, no need to scroll horizontal. Default active filter button should be All. Try to make to-do button
like calendar like Google calendar or Teams calendar. Also in filters date filter should be there like from
this date to xx date (custom)."

| Change | Status | Notes |
|---|---|---|
| Price list loaded: **Nursery Core / Focus / Plus kits** (K05–K07, with school price, MRP and contents) and **33 optional items** (O01–O33) | ✅ | One-time migration `20261010090000_price_list`; replaced the 7 unpriced add-ons (A01–A07) |
| Products have an **MRP**; adding a product to a quotation fills in MRP and price | ✅ | Settings → Products |
| **Conflicts list** for the client (22 points) | ⏳ waiting on client | [PRICING.md](PRICING.md), also Settings → Project documents → Pricing & conflicts |
| **Create quotation on a lead** (not yet converted); moves to the opportunity when the lead is converted; sending it sets a New lead to Contacted | ✅ | Lead page → Quotations card |
| Lead source **Social Media** replaces Facebook and Instagram (existing leads updated) | ✅ | Migration `20261010100000_social_media_source`; Excel template follows |
| **Pipeline** fits the screen: 6 columns in one row on a computer, 3 on a tablet, one under the other on a phone | ✅ | No sideways scrolling |
| Default filter **All** on leads, opportunities and reports | ✅ | "Active" is still one tap away |
| **To-do calendar**: Month and Week views (week with hours 8 AM–8 PM), Today / ‹ / ›, colours for school follow-up, own to-do, overdue, done; click an item to Done / Postpone / Cancel. Phones: dots + day agenda | ✅ | To-do → Calendar |
| **From – to date filter** on leads (Added), opportunities (Added), clients (Client since), outstanding (Invoice date) and To-do list (Due); PDF/Excel follow it | ✅ | |

## R29. Transport by location, prices only from the Excel, kits changed per school (3 Oct)

"Transportation cost is different for different location so we will add that but without knowing customer and
it will not display anywhere in SO, Quotation but we will include it in price; user should have that option
where to add that. PDF are given to you only for format not the pricing. Pricing will be as per given excel and
this rule for transportation, so take all pricing from excel only, not from PDF. Also some client ask for
optional items so there should be option for optional items to add in kit. Also some client remove some items
from kit to reduce price, that option should be feasible."

| Change | Status | Notes |
|---|---|---|
| **Transport (hidden)** box on every quotation line, per kit: added into the price the school sees; never printed on the quotation, PO template, sales order, proforma, invoice or receipt | ✅ | The salesperson chooses the line(s); the editor shows "School sees ₹…"; stored separately for our reference |
| The Excel's fixed **"Freight Transport" ₹100** taken out of the Focus and Plus kits: **Focus ₹2,854**, **Plus ₹3,144** (MRP unchanged) | ✅ | Migration `20261011090000_kit_options` |
| **Prices only from the Excel:** the class kits' prices that came from the sample PO (Play Group ₹2,360, Nursery ₹2,760, LKG ₹2,975, UKG ₹3,175) cleared | ✅ | They show "Not set" until the client gives prices ⏳ |
| **Change kit items** on a quotation: untick items to take them out, add optional items; MRP and price move by those items' prices; the line text says what changed (e.g. "Nursery Focus Kit (without Shape Kit; with Bag)") and the kit checklist sent with the PO follows it | ✅ | Needs item prices in the kit (Nursery kits have them; Settings → Products: "Item | school price | MRP") |

## R30. To-do opens on the calendar; double-click a date to add (3 Oct)

"In To-Do default view should be Calendar not list. Also if we double click date we should able to add own
to-do in calendar."

| Change | Status | Notes |
|---|---|---|
| To-do opens on the **Calendar** (month); **List** is one tap away (`/tasks?view=list`) | ✅ | |
| **Double-click a day** (month) or a day header / hour (week) to open "New to-do" with that date (and hour) filled in | ✅ | Double-clicking an existing item opens that item instead |
| Phones (no double-click): each day's list under the calendar has a **+ Add** button | ✅ | |

## R31. Choose the financial year after login (3 Oct)

"As this CRM will be used every year, at start there should be option to select Financial year (Apr-Mar). After
year completed there will be renewals of some clients and some client will not continue with. Also option to
select all financial year, specific year. If client not continued with us next year still his data won't be lost,
it will be there in our record so next year we can contact him. After login there should be screen to select
financial year first, like Apr26-Mar27 (it will display as 2026-27)."

| Change | Status | Notes |
|---|---|---|
| After login, a **Choose financial year** screen: each year as **2026-27** (Apr 2026 – Mar 2027), newest first, plus **All years** | ✅ | `/year`; next year appears from February; remembered on the device |
| The chosen year shows in the top bar (**FY 2026-27**, on phones **26-27**); tap it to change any time | ✅ | |
| Leads, opportunities, pipeline, outstanding, ledger, dashboard and their PDF/Excel follow the chosen year | ✅ | Items still open carry into the next year (see Business rules) |
| **Clients are never removed by year.** Clients list shows **In 2026-27: Renewed / New / Ordered again / Not renewed / No order**, with the year's order value, and filter chips for each | ✅ | Schools that didn't continue stay listed with "last ordered 2025-26", so they can be contacted again |
| A school's own page always shows its full history, whatever year is chosen | ✅ | |

## R32. Renewals follow the financial year (3 Oct)

"Follow the financial year (April – March)." (answer to the question in R31) ✅
Renewal opportunities are now for the **next financial year** (e.g. **FY 2027-28** while in 2026-27), valued at the
client's orders in the current financial year (or their latest order), to close by 31 March. Existing renewals
labelled 2027-28 already match. Screens say "FY" instead of "AY". (The client's PO form keeps its own "Academic
Year" heading.)

## R33. PO "Refer checklist", full check as owner and salesperson, workflow guide (4 Oct)

"In PO template if material excluded then written refer checklist but where is checklist. How we are school know
what is excluded. Now check everything as business owner and sales person view … also give me one document of
workflow for client (if needed add workflow tab for now, we will remove it later) but client should understand
every button and workflow, dependencies and everything."

| Change | Status | Notes |
|---|---|---|
| PO template **Material Exclude** now lists the items taken out of each kit ("Nursery Focus Kit: Shape Kit"), or "Nothing excluded" | ✅ | From the quotation's "Change kit items" |
| The **kit checklist is attached to the PO PDF from page 2** (removed items left out, added items under "Added for this school") | ✅ | WhatsApp message says so; separate checklist link kept |
| Full walk-through in the browser as a salesperson (lead → call → quotation with kit changes and transport → opportunity → PO template → Won → client → signed PO → sales order → invoice → part payment → receipt → dispatch → To-do) and as the owner (every page, every PDF/Excel export, year filters, access rules, phone width) | ✅ | Fixes below |
| Fix: a lead that was **already sent a quotation converts at Proposal Sent** (55%) with a "Follow up on the quotation" call, not Interested / "Schedule demo" | ✅ | |
| Fix: **deal value fills in from the PO template** (kits × rate) when nobody typed one, so the pipeline and dashboard aren't ₹0 | ✅ | A typed value is never overwritten |
| Fix: client page header squeezed the school name on laptop screens | ✅ | |
| Fix: "sent by downloaded" → "sent by download" | ✅ | |
| **Workflow guide** for the client: `docs/WORKFLOW.md`, also a **How it works** menu item for everyone (with Print / save as PDF) and a tab in Settings → Project documents | ✅ | Switch off in Settings → Features → "How it works guide" when no longer needed |

## R34. Only Hot and Warm when a lead becomes an opportunity (4 Oct)

"After client converted to opportunity at start there should only 2 category Hot and Warm, remove Cold." ✅
Convert to opportunity, the "convert" tick on Log interaction, saving a lead as Qualified and the lead Excel
template / upload now offer only **Hot** and **Warm**. **Cold** is still available later in the opportunity window
(a deal can cool down), and in the category filter, so existing Cold deals stay visible.

## R35. Edit wrong details; one change shows everywhere (4 Oct)

"We should be able to change lead details or edit it cause there is always chances of wrong data entry. Change at
one place should reflect everywhere." ✅

| Change | Status | Notes |
|---|---|---|
| **Edit school details** on a converted or disqualified lead (before: read-only after conversion) | ✅ | Active leads are edited on the page as before |
| **Edit school details** in the opportunity window (school name, contact, designation, mobile, email, state, city, area, address, curriculum, strength, branches) | ✅ | For renewal deals it corrects the client |
| One correction (lead, opportunity or client **Edit details**) updates the lead, its opportunities, the client and draft quotations | ✅ | Sent quotations keep what the school received; orders, invoices and receipts read the client's current details |
| Timeline note "School details corrected: mobile, …" | ✅ | |

## R36. Accounts section: payments approved before receipts (4 Oct)

"Now create one account section; currently it will be under admin account, later we will decide owner of account
section. In account, once payment recorded by user it will go for approval to accounts; once it is approved it will
reflect in system and then only user or account can send payment receipt to school owner."

| Change | Status | Notes |
|---|---|---|
| **Accounts → Payment approvals** page (Director / Admin login for now), menu count badge, bell alert | ✅ | Owner of Accounts to be decided ⏳ (a separate role can be added) |
| Payments and advances recorded by the team wait as **Awaiting approval**: not counted (client strip, Outstanding, Ledger, Dashboard, targets), no receipt; can't be recorded twice | ✅ | |
| **Approve**: counts as received, gets the receipt number (so rejected entries leave no gaps), receipt window opens; recorder gets a "Send receipt" to-do | ✅ | Receipt can be sent by the user or Accounts only after approval |
| **Reject** with a reason: never counts; recorder gets a to-do with the reason and may delete the entry | ✅ | |
| Dashboard Finance tile "Waiting for Accounts", PDF/Excel of the approvals page, switch in Settings → Features | ✅ | Payments recorded by Accounts count at once; existing payments stay approved |

## R37. Expenses, reimbursements and advances (4 Oct)

"Our sales team visits multiple cities so they have to spend money on hotel, travel, meal etc. Also some money is
spent from the company's accounts for services, licenses etc. Currently they take bill photos and upload them in the
company WhatsApp group and one person maintains the record and reimburses money at month end or in the meantime.
Also the company gives some money in advance to employees for such spends … now we want this to happen in this CRM
so every money gets counted."

| Change | Status | Notes |
|---|---|---|
| **My expenses** for everyone: add a spend with the **bill photo** (camera on phones, shrunk automatically; or PDF), kind, amount, city, what for, school; paid from **own money** or **advance** | ✅ | Menu → My expenses |
| **Accounts → Expenses**: approve / reject (reason → to-do), view bills | ✅ | Director / Admin for now (R36 owner decision pending) |
| **Pay back** a person's approved own-money spends (date, reference) | ✅ | |
| **Advances** to employees (given / returned); balance = given − returned − spent from advance | ✅ | Shown to the employee too |
| **Company-account expenses** (services, licences…) entered by Accounts | ✅ | |
| PDF / Excel, dashboard Finance tile "Expenses", bell alert, menu badge, financial-year filter, feature switch | ✅ | |

## R38. Expenses without bills, company credit card, Director approval (4 Oct)

"Some expense will not have bill so first question is: is bill available? If yes then upload option, if not then
description of bill. Even Director and account person will have expenses from company account, so expense approval
should be to Director; keep in memory once we give credential to Director. Also add one more option of company's
credit card in who paid."

| Change | Status | Notes |
|---|---|---|
| **Is the bill available?** Yes → upload bill; No → description of the expense and why there is no bill | ✅ | Shown on the card and in the export |
| **Company credit card** in Who paid | ✅ | Not paid back; not counted against an advance |
| **Director approves expenses**, including Admin / Accounts' own | ✅ | Until a Director login exists, Admin approves; ⏳ create the Director's login (STATUS.md) |

## R39. Company accounts: complete view of the company's money (4–5 Oct)

"One more addition we will do tomorrow: company's complete account — money received, money spent, outstanding etc.,
whatever is required to see the company's finance. First give plan, then we will proceed tomorrow."

**Status: ✅ built 5 Oct** (first version). Owner's answers to the questions below (5 Oct): "1. I'll provide, ask me when
we deploy on main domain. 2. Separate bills and salaries. 3. Not sure. 4. Yes. 5. Keep option if any services with GST
it will apply."

| Change | Status | Notes |
|---|---|---|
| **Money accounts** (bank, cash, credit card, other) with opening balance and date | ✅ | Accounts → Account books → Add account. ⏳ Real bank accounts and opening balances: owner gives them at the main-domain move (STATUS.md) |
| Every rupee tagged to an account: school payments ("Received into" on approval), company expenses, pay-backs, advances | ✅ | Defaults by mode (cash → cash box, card → card, else bank); can be moved later in the account book |
| **Transfers** between accounts | ✅ | Not counted as money in / out |
| **Other money in / out** (interest, capital, loans, refunds / rent, utilities, bank charges, GST / TDS paid, CA fees…) with voucher photo | ✅ | Money out waits for the Director (as expenses, R38); money in needs no approval |
| **Supplier bills to pay** (separate from salaries, answer 2): bill photo, due date, GST %, Director approval, pay in parts | ✅ | Accounts → Bills to pay; bell for bills due within a week / overdue |
| **Salaries** (separate, answer 2): monthly register, gross − deductions = take-home, Director approval | ✅ | Accounts → Salaries |
| **Company finance overview**: money in / out, by month, where from / where to, balances, still to come in, still to pay, income vs expense, GST summary | ✅ | Management view (answer 3: "not sure", so the CA keeps the official books; PDF / Excel for the CA) |
| **Account book** per account with running balance, "Matched" tick, move entry to another account | ✅ | Accounts → Account books |
| Cash collected by salespeople (answer 4) | ✅ | Payment approval (R36) is the hand-over check; Accounts picks the account on approval |
| **GST option** on bills (answer 5) | ✅ | 0 / 5 / 12 / 18 / 28 %; GST summary on the overview |
| PDF / Excel: finance, bills, salaries, account book | ✅ | Plus two lines in the dashboard export |
| Feature switch "Company accounts" | ✅ | Settings → Features |

Original plan (4 Oct):

Plan (management view of the company's money; the CA keeps the statutory books, the CRM gives them exports):

1. **Money accounts**: where money sits: each bank account, Cash, Company credit card. Opening balance as on the start
   date (1 Apr 2026 or go-live). Settings → Money accounts (Accounts only).
2. **Every rupee tagged to an account**:
   - School payments: on approval Accounts confirms the account (bank for UPI / NEFT / cleared cheque, Cash for cash).
   - Expenses: company account / company card / cash; pay-backs and advances paid from an account.
   - **Transfers** between accounts (cash deposited in bank, card bill paid from bank).
3. **Other money in / out** not linked to a school: salaries, rent, printing-press / supplier bills, GST / TDS paid,
   bank charges, loans, capital, interest, refunds. Entry: date, in or out, category, amount, account, party,
   reference, bill photo, note. Director approves outgoing entries (same rule as expenses, R38).
4. **Company finance overview** (Accounts → Company finance), for the chosen financial year / month / custom dates:
   - Money in (school collections, other income) vs money out (by category); net; month-by-month in vs out.
   - **Balances today** per account (bank, cash, card).
   - **To receive**: schools' outstanding + ageing, cheques in hand, payments waiting approval.
   - **To pay**: owed to employees (pay-backs), card bill, supplier bills due (if payables are included).
   - Simple income vs expense view (invoiced sales vs approved spending).
5. **Account book** per money account: date, particulars, in, out, running balance (like the client ledger), with a
   "matched with bank statement" tick per entry for monthly checking.
6. **Reports** (PDF / Excel): income & expense, cash flow, expenses by category / person, collections by school /
   salesperson, account books; all follow the financial-year choice.
7. **Access**: Accounts (Director / Admin) only; feature switch in Settings → Features.

Later (phase B, if wanted): supplier bills and payables, bank-statement Excel import and auto-matching, monthly
budgets vs actual.

Questions for the owner (answers needed before building):
- Bank account names (and the company card) and their **opening balances**, and from which date.
- Should salaries, rent and **printing-press / supplier bills** be entered here? Include "bills to pay" (payables)?
- Is this the company's management view (CA keeps Tally / statutory books), or should it replace the accountant's books?
- Do salespeople collect **cash** from schools?
- Any sales with GST other than 0% that need a GST summary?

## R40. AI features (chatbot etc.) (5 Oct) — ON HOLD

"Can we implement AI/ML here, chatbot etc.?" → after hearing it has a running cost: "We have to pay cost so let's not
implement it right now."

**Status: ⏸ not building now** (owner's decision: AI services charge per use). Ideas discussed, for later:
1. Read expense / supplier bills from a photo (amount, date, supplier, GST filled in).
2. "Ask the CRM" chat in plain English / Hindi / Marathi, answering from the CRM's data within each person's access.
3. How-to help chat built on `docs/WORKFLOW.md`.
4. Draft WhatsApp follow-ups, payment reminders, quotation notes.
5. Meeting notes → summary, next follow-up date, to-do.
6. Morning summary per person.
7. Predictions (win chance, renewal risk, cash forecast): only after about a year of real data.

If revived: needs an AI provider account and key (Vercel environment variable only), a monthly spending limit, and a
switch per feature in Settings → Features.

## R41. Mobile 10 digits, competitor "Other", one WhatsApp tab, client ledger, renewals with dues (5 Oct)

"1. In mobile number field we can type more than 10 digits now, please fix this to 10 digits only. 2. After
converting to opportunity there is option like competitor, there is fixed option; if we select Other there should be
type box to fill details. 3. While sending on WhatsApp if WhatsApp Web tab is already open it should go to that tab
directly in same browser. 4. If we select particular client, that client's ledger should be shown in his window in
ledger section, where PO number and timeline should also reflect. 5. Tell me how renewal works and how outstanding will
be handled if client with outstanding renewed."

| Change | Status | Notes |
|---|---|---|
| **Mobile: exactly 10 digits** on New lead, lead / school details, client contacts, users; Excel upload checks it | ✅ | Box takes digits only, stops at 10; pasted +91 / 0 removed; existing numbers tidied to 10 digits |
| **Competitor "Other" → type which** (opportunity window and Lost) | ✅ | Required when Other is chosen; shown on the pipeline card and in the dashboard's Competitors met |
| **WhatsApp reuses one tab** on a computer | ✅ | WhatsApp Web in one named tab, reused for every send. A WhatsApp Web tab opened by hand can't be reached by any website (browser security); phones open the app |
| **Ledger tab in the client's window** with **PO No.** per line; PDF / Excel; PO numbers also in the timeline | ✅ | Chosen financial year; "Other periods" opens the Ledger menu. Ledger menu and export also got the PO No. column |
| How renewals work and dues on renewal | ✅ answered | Old invoices keep their balance; new order gets its own invoice; ledger carries the old balance as opening; renewal not blocked (BUSINESS_RULES.md) |

## R42. Host on the client's domain and move everything to them (8–10 Oct) — LATER

"If we want to host this on their domain and move to completely there, what's the process?" Decisions: "We will keep
GitHub ours." "1. I'll provide [the domain] 2. Copy current data by cleaning our dummy data 3. Setup as their
requirement." Then: "We will not do it right now; once their testing is complete then we will start this process."

**Status: ⏸ waiting for the client's testing to finish.** Plan when it starts:
1. Owner gives the domain (e.g. crm.wonderlearning.in) and who manages its DNS.
2. Client creates Vercel and Neon accounts with a company email (paid plans for business use and backups).
3. Code stays in our GitHub; their Vercel gets it either by adding us to their Vercel team or by a GitHub Action
   deploy with their token (their choice). Live branch set to `main`.
4. Clean our dummy / test data, then copy the database to their Neon (Singapore), pausing entries ~30 minutes;
   check record counts.
5. New Vercel project with new settings (database link, new login secret, email); add the domain + DNS record.
6. Android app pointed at the new address and rebuilt; old vercel.app address redirected so links already sent
   keep working; documents updated.
7. Before go-live: bank accounts + opening balances (R39), Director login (R38), starting receipt / PO numbers,
   backups on.
8. Written agreement: code ownership / licence, support terms, a copy of the code for the client if work stops.

## R43. Salesperson filter, opportunity sort, direct conversion, remove client, WhatsApp with PDF, transfers (14 Oct)

"1. In dashboard filter as per sales person should be added. 2. Opportunity should be sort option as per date and time,
newest to oldest or oldest to newest. 3. Opportunity to client should be direct option, no need set stage as won.
4. Remove client option to admin only if mistakenly converted to client but lead will be there. 5. In WhatsApp sending
(invoice, receipt, quotation etc.) link and document both should be sent, not only link. 6. Transfer client or lead to
other sales person option should be available and it must transfer after sales head or admin approval. First remove
all data which is filled in website right now and then execute these changes."

| Change | Status | Notes |
|---|---|---|
| **Remove all current data** | ✅ done by the Admin; page removed (R45) | Temporary **Settings → Clear test data** (type CLEAR): empties leads, deals, quotations, clients, orders, invoices, payments, to-dos, history, targets, expenses, company accounts and transfers; keeps logins, products, locations, document texts, numbering settings and feature switches; numbering restarts. The data lives only on the live site, so the Admin clicks it there; the page is removed afterwards |
| **Salesperson filter on the dashboard** | ✅ | "Salesperson" (Admin, Director, Sales Head): the top strip, all sections, targets, renewals and the export follow it |
| **Opportunity sort** by date and time | ✅ | Newest first (default), Oldest first, Expected close soonest; "Added" date + time on each row and in the export |
| **Convert to client directly** | ✅ | Button in the deal window at any open stage; marks the deal Won on the way |
| **Remove client** (Admin / Director) | ✅ | Only while there are no orders, invoices, payments, dispatches or renewals; deal reopens at its stage before Won; lead stays |
| **WhatsApp sends the PDF with the link** (quotation, PO template, invoice / reminder, receipt) | ✅ | Phones: share screen with PDF + message. Android app 1.3: straight into WhatsApp (staff reinstall the app). Computers: WhatsApp Web + PDF saved to attach (WhatsApp Web can't take a file from a website automatically) |
| **Transfer lead / client with approval** | ✅ | Transfer button on lead and client pages; Transfers page (badge, bell, PDF / Excel); Sales Head / Admin / Director approve or reject; their own transfers move at once; feature switch |

## R44. Salesperson filter on Leads (14 Oct)

"In leads tab filter as per sales person should be added for admin and who has access to all sales person."

| Change | Status | Notes |
|---|---|---|
| **Salesperson** filter on the Leads list (Admin, Director, Sales Head: those who see everyone's leads) | ✅ | "All salespeople" or one person; works with status, source, search, dates and sort; the PDF / Excel follow it. Salespeople still see only their own leads |

## R45. Remove Clear test data; today's to-dos after login; 15-minute reminders; read / unread (14 Oct)

"1. Now remove clear test data button. 2. After login and selecting financial year person should be reflected with his
to-do for today notification; after skip he can go to main page. Also in notification there should be reminder before
15 min for his task. Also there should mark as read and mark as unread option in notification symbol."

| Change | Status | Notes |
|---|---|---|
| **Clear test data** page removed | ✅ | Menu item, page and code removed |
| **Today's to-dos** after login + year | ✅ | Overdue and today's to-dos with times and schools; Open my to-dos / **Skip, go to dashboard**. Not shown when the year is changed later |
| **Reminder 15 minutes before** a timed to-do | ✅ | Pops up on screen and sits at the top of the bell; the bell checks every minute while the CRM is open. Optional "Allow pop-up reminders on this device" for browser notifications. Not a push message when the CRM is closed (that would need a push-notification service) |
| **Mark as read / unread** in the bell | ✅ | Per line and "Mark all read"; badge counts unread; remembered per person on every device; a line returns as unread when its content changes |

## R46. Lead source optional; to-do colours by status; quotations editable (26 Oct)

"1. Remove mandatory (*) to source in lead. 2. In to-do completed should be reflected as green and non completed should
be reflected and also overdue to-do should be reflected there. 3. Quotation should be editable."

| Change | Status | Notes |
|---|---|---|
| **Lead source optional** | ✅ | New lead form, lead editing and the Excel template ("Lead Source", no *; an old template with "Lead Source*" is refused, so download a fresh one). Existing leads unchanged; empty shows "Not specified" in the dashboard's lead sources |
| **To-do colours**: done green, pending blue, overdue red | ✅ | Calendar (month, week, phone agenda) with counts on top and an "Overdue: still to do" strip listing every overdue to-do (also from earlier months); List view: red Overdue card, green done items |
| **Quotations editable** | ✅ | Drafts as before; sent quotations now have **Edit** too (same number; timeline note; send again). Fixed once a sales order is made from it (then Revise). PO template quantities follow their lines |

## R47. New "Kit Cost" price list replaces all old products (26 Oct)

"For quotation this is new list. Remove all old items from old data and use this new data, both sheets. For our
reference keep old items and list somewhere in your memory; if they ask for this again then we can use that."

| Change | Status | Notes |
|---|---|---|
| Sheet **"pg to ukg"**: Play Group / Nursery / LKG / UKG kits with every item's rate and MRP, in four modules | ✅ | K01–K04 updated in place: Play Group ₹2,425 / MRP ₹3,640 · Nursery ₹3,085 / ₹4,705 · LKG ₹3,370 / ₹5,065 · UKG ₹3,460 / ₹5,205 (sums of the items; match the sheet's module totals) |
| Sheet **"Other Note book"**: 10 other books / notebooks | ✅ | O01–O10, no prices in the sheet: ⏳ prices from the client (docs/PRICING.md) |
| **All old products removed** | ✅ | Nursery Core / Focus / Plus kits, the 33 optional items and any other product; old quotations / orders / invoices keep their lines (text and prices) |
| **Old list kept for reference** | ✅ | `docs/OLD_PRICE_LIST.md` (readable) and `src/lib/kits-old.ts` (code); CLAUDE.md points to it |

## R48. PDF with every WhatsApp, PO checklist ticks, delete / auto-add cities, new lead source (30 Oct)

"1. While sending quotation/SO/any doc to client with link downloadable PDF should be send. 2. While sending PO template
only selected kit/items should be shown from page 2. 3. In location admin should able to delete city. 4. PO template
checklist should be editable and should have check icons to select and unselect. 5. If user fill the another city in
while uploading leads then city should automatically to added to locations. 6. In lead source "direct school visit"
option should be added."

| Change | Status | Notes |
|---|---|---|
| **PDF + link on every WhatsApp send** | ✅ | Already for quotation, PO template, invoice / reminder and receipt; now also **proforma invoice** (sales order: "Send proforma"), **delivery challan** and **credit note** (WhatsApp button beside each PDF). Each message has a private link to the PDF that opens without logging in |
| **PO template: only the selected kits / items from page 2** | ✅ | Kits with a quantity are selected by default (every kit while no quantity is typed); only selected kits get a checklist page, and only their ticked items |
| **PO checklist editable with check icons** | ✅ | In "Send PO template": a round tick per kit and per item (Tick all / Untick all). Unticked items are left off the checklist and listed under "Material Exclude". The PDF's checklist pages show a green ✓ beside every item |
| **Admin can delete a city** | ✅ | Settings → Locations: × on each city (asks first). Leads and clients already in that city keep it. Clicking the name still hides / shows it |
| **New city in the lead upload added automatically** | ✅ | A city not listed under a listed state is added to Settings → Locations (the result says which). The Excel's City dropdown now warns instead of refusing, so a new city can be typed. An unknown **state** is still refused |
| **Lead source "Direct School Visit"** | ✅ | Lead form, filters and the Excel template's dropdown |

## R49. Quotation page 2: only the selected kits (3 Nov)

"In quotation second page only selected kits and componenets should be displayed not everything."

| Change | Status | Notes |
|---|---|---|
| **Quotation page 2 lists only the quoted kits and their components** | ✅ | Each quoted kit gets a coloured heading and its groups / items as changed for this school (removed items left off, added items under "Added for this school"); two kits per page, more pages if needed; other quoted lines under "Also quoted". The fixed Settings → Quotation page 2 text (incl. Support & Services) now prints only when a quotation has no lines |

## R50. Convert to PO; sales orders only from received POs (3 Nov)

"1. After send quotation there should be button of convert to PO where PO template will be sent or recieved PO will be
uploaded. 2. After selecting sales order only converted PO options should be displayed."

| Change | Status | Notes |
|---|---|---|
| **"Convert to PO" on a sent quotation** | ✅ | Two choices: **Send PO template** (as before) or **Upload received PO**: school's PO number (required), PO date, signed PO file. The quotation then shows "PO received" and "View PO"; the button becomes "PO" to correct it. Same on the client page (PO steps 1–3) |
| **New sales order lists only converted POs** | ✅ | Only sent quotations with a PO received are offered; "Blank order" removed. The order is filled with the kits, PO number and date; the PO file goes onto the order by itself |

## R51. School's logo on its PO template (3 Nov)

"If school or client send us their logo then in their PO template their should be there logo in PO template."

| Change | Status | Notes |
|---|---|---|
| **School logo on the PO template** | ✅ | "Send PO template" → School logo: Upload logo (PNG or JPG, up to 2 MB), Replace logo, Remove. Printed top left on page 1 of the PO template (download, preview and the WhatsApp link). One logo per school, kept on the lead and the client, so later PO templates have it. Schools without a logo: PO as before |

## R52. Website design in the theme of the business (6 Nov)

"Use adobe and canva connector and make website design very best as theme of there business."

| Change | Status | Notes |
|---|---|---|
| **Brand colours and fonts** | ✅ | Purple #6C2D91 (the logo's purple, also on the quotation PDF) as the main colour; the logo's six puzzle colours (red, orange, green, yellow, blue, purple) as a colour band on the side menu (and the top bar on phones); headings in Quicksand, the rounded, friendly font Adobe's type-palette tool suggested for an educational brand; rounder cards, buttons and fields; dark mode re-tuned to match. Screens and layouts are unchanged |
| **New sign-in page** | ✅ | Purple welcome panel: six children each holding up a puzzle piece with a letter, spelling W O N D E R in the logo's colours (owner's idea, 6 Nov), "Empowering Child Education" and the sign-in card (stacked on phones) |
| **The whole CRM in the Wonder Learning look** (owner, 6 Nov: "after sign in everything should feel like Wonder Learning environment… dont touch structure and setup process just design and look") | ✅ | Side menu icons on tiles in the puzzle colours; page titles underlined with the six-colour band; dashboard welcome banner (purple, with the six children holding W O N D E R; same greeting, line and PDF/Excel buttons); faint puzzle pieces in the page background; coloured puzzle dots on card titles; pop-ups, side panels and the chosen tab carry the colour band; lavender table headings; a puzzle piece on empty lists; purple notices. No screen, button, step or data changed |
| **Canva illustration (children with puzzle pieces)** | ✖ Not used | Owner's decision (6 Nov): keep the WONDER puzzle pieces on the sign-in page |

## R53. Client meeting points (24 Nov)

"Retention clients: existing client, renew client, left client; client should be segmented based on new/retain/carry fwd.
Slow browsing site on different systems and browsers. Incomplete material received / return material / part delivery
(how to handle this). WhatsApp reminder (for payments / follow up / delivery notification etc.). State and complete
cities inside state should be displayed. Marketing material: ppt, videos, animations, HTML files, pdf's etc. for
presentation to client. After client conversion we will upload some mandatory documents in client profile; status of
completion should reflect on display so user or admin will get to know how many documents are pending from client.
Outstanding should be displayed in pie chart for all clients with percentage on finance dashboard."

Owner's answers: no "carried forward" term; instead plan how to bring in the client's **old data**. Returns: handled
**both ways** (sometimes money returned, sometimes replaced). WhatsApp automatic: **on hold** until the API and client
approval. Locations: **all states and union territories**, and all **districts** of the selected state. Marketing:
large files as **Google Drive links**. Mandatory documents: **client will provide the list**. Outstanding pie:
**overall outstanding**.

| Change | Status | Notes |
|---|---|---|
| **Outstanding pie on the finance dashboard** | ✅ | Finance → "Outstanding by school": pie of the overall outstanding, each school's ₹ and %, seven largest by name + "Others"; tap a school to open its invoices; in the dashboard PDF / Excel |
| **All states + union territories, all districts of a state** | ✅ | 28 states + 8 union territories, 782 districts loaded into Settings → Locations (lead form, filters, Excel template). Written from knowledge (owner chose this, 24 Nov) as the official list couldn't be downloaded here: to be checked against the Local Government Directory; fix any name in Settings → Locations. Cities already added stay |
| **Incomplete / returned material, part delivery** (replace or refund) | ✅ | Part delivery: dispatch in lots, "x of y kits sent · n to go" (already there). New: **Report problem** on an order or challan (short / damaged or wrong / returned, kits, what exactly); settle by **Send replacement** (replacement challan, not counted against the order), **Refund / adjust** (Admin / Sales Head: credit note on the invoice or money paid back) or **Close** with a note; open problems on the dashboard |
| **Mandatory client documents with completion status** | ✅ | Settings → Documents → Mandatory client documents (starting list until the client's arrives); each client: "x of y received" bar, ticks, Upload per pending document, count on the tab and header; Clients list tag + **Documents pending** filter (in the export too); dashboard count |
| **Marketing material library** (small files uploaded, large files as Drive links) | ✅ | Menu → Marketing material (switch in Settings → Features): Admin / Sales Head add files (≤ 4 MB) or Google Drive links by category; everyone opens, downloads, shares on WhatsApp or copies a private link; HTML runs sandboxed |
| **Client segments** (new / renewed / not renewed / left) and **old data import** | ⏳ | Needs a sample of the client's old data |
| **Slow site on some systems / browsers** | ⏳ | Needs which pages, devices and browsers |
| **WhatsApp automatic reminders** | ⏸ On hold | Until the WhatsApp Business API and client approval |

## R54. Inventory: production orders, dispatch out, returns in (25 Nov)

"Today we will work on inventory part; you have just related to CRM not everything like paper and ink etc. You have
product list, you have items in each kit. Now we will work on PO, means order received and production order to
production team, Sales order (material dispatch) means outbound. Invoice and payment already exists there. Also
return material in inventory, damaged etc. Whichever things related to our CRM."

Owner's choices: stock of **items and finished kits**; **one store**; production order **made by itself from the PO**
with a **new Production login**.

| Change | Status | Notes |
|---|---|---|
| **Stock items** from the product list (kits, items in kits, other books) | ✅ | Kept in step with Settings → Products; class books / notebooks per class, other items shared; paper / ink not tracked |
| **Production order to the production team** | ✅ | Made by itself when the sales order is created from the received PO; Start production → Mark ready (kits in, items out) · Cancel · Undo ready; items needed vs stock; "Make production order" for older orders |
| **Sales order dispatch = outbound** | ✅ | Each challan takes its kits / items out of stock; a deleted challan puts them back; replacements take out the kit or the chosen item |
| **Returns / damaged** | ✅ | On Report problem: back to the store as good or damaged stock (kit or item); damaged kept apart; repair / write off |
| **Stock screen** | ✅ | In stock, damaged, in production, needed, to dispatch, free; Short / Low (reorder level); adjustments and opening stock; movements; PDF / Excel; dashboard counts |
| **Production login** | ✅ | New role "Production" (Settings → Users): sees only Inventory & production |

## R55. Mark ready: adjust stock automatically or from an editable list (25 Nov)

"When production team mark ready all items should adjusted automatically or there should be editable confirmation
list display to adjust stock at once and direct option for everything inside order is ready."

| Change | Status | Notes |
|---|---|---|
| **Direct "Everything is ready"** | ✅ | Mark ready → **Everything is ready**: all kits left go into stock and all their items come out, in one click |
| **Editable confirmation list** | ✅ | Same window: kits finished now per line and items taken out (worked out from the kits, follow the kit numbers until changed by hand), with today's stock; **Save this list** updates all stock at once. Fewer kits than ordered: the order stays In production and the rest is finished later (batches). **Undo finished** reverses them |

## R56. Order tracker under Operations (25 Nov)

"In operations tab add one more tab with relevant name where Open PO status, SO status, Production status should be
display with proper information so track of everything can be taken from there."

| Change | Status | Notes |
|---|---|---|
| **Order tracker** (Operations menu) | ✅ | One card per order: PO received → Sales order → Production → Dispatch → Invoice → Payment with numbers, dates, kits done / sent, balance; current step highlighted, "Next" step, days late; filters by stage (incl. "PO received, no sales order"), search, PDF / Excel |

## R57. ID card designer for schools (marketing tool) (25 Nov)

"Review this id card designs this is regarding marketing material. Now plan is that sales representative will show school
directly how will there name and school appear there. So he will upload logo and school details and press generate
button and automatically there design will generate in different format. For now take Photo, name and logo by your
choice for real time there should be pop up appear. It can be separate HTML tool or add tools section inside marketing."

Owner's choices: **rebuild the designs as live templates**; **both** a Tools tab in Marketing and a separate HTML file
for now (final approach decided later); **Download PNG / PDF and Share on WhatsApp**; **ID card now, ready for more**
(visiting cards, certificates… later).

| Change | Status | Notes |
|---|---|---|
| **8 ID card designs as live templates** | ✅ | Redrawn from Hiren Sir's PDFs as sharp graphics (no "GGK" watermark, no blurred icons): Red & orange, Green waves, Blue & red, Purple stripe, Cream & navy, Navy & yellow, Navy circle, Navy diagonal; long school names shrink / go to two lines |
| **Marketing → Tools → ID card designer** | ✅ | Pick a lead / client (fills name, address, phone and the logo saved for its PO template) or type them; upload logo; sample student, photo, class, birth date, mobile, address (changeable) |
| **Generate → pop-up with all designs** | ✅ | Tap one to see it large, Previous / Next |
| **Download PNG / PDF, Share on WhatsApp** | ✅ | PNG picture; PDF at real card size (85.6 × 54 mm); "Download all designs (PDF)"; WhatsApp: on phones the picture goes straight to WhatsApp, on computers it is saved and WhatsApp Web opens |
| **Separate HTML file** | ✅ | `id-card-designer.html` (link on the Tools tab, or /tools/id-card-designer.html): opens in any browser without login or internet |
| **More design types** | ⏳ | Ready to add (visiting card, certificate, admission form…) when the owner sends samples |

## R58. Book cover designer with the school's logo and address (25 Nov)

"Now access wonder learning folder and view all 3 PDF's now we have to make same tool for book covers as well. One
compressed PDF I have uploaded here for your review and coding. Other are getting uploaded on drive."

Owner's choices: **replace the Wonder Learning logo with the school logo and the address with the school address**;
use the existing PDFs (no clean artwork); **covers in the CRM only** (not in the separate HTML file); **start with UKG**,
Nursery and LKG once their compressed PDFs arrive.

| Change | Status | Notes |
|---|---|---|
| **UKG book covers (Book 1–9)** in Marketing → Tools ("What to design") | ✅ | Client's covers (back + front) with Wonder Learning's logo box and address painted out; front box: school logo + name; back: school logo, name, address, phone. MRP, class, book number and pictures unchanged |
| **Pop-up, download, share** | ✅ | Same as ID cards: all 9 in a pop-up; JPG picture, PDF at the real cover size (back + front, 436.9 × 279.4 mm), all 9 as one PDF, WhatsApp |
| **No logo: no initials on covers** (26 Nov: "if logo is not uploaded then dont use initials at front as logo") | ✅ | Without a logo the front box shows only the school name (larger, across the box) and the back starts with the name; ID cards still show initials |
| **Nursery and LKG covers** | ⏳ | Waiting for compressed PDFs (the 62 MB Nursery PDF on Drive is too big to download) |

## R59. Offline HTML file for the UKG book covers (25 Nov)

"Can we generate same HTML for UKG book cover."

| Change | Status | Notes |
|---|---|---|
| **book-cover-designer.html** | ✅ | Like id-card-designer.html: one file (about 4 MB, the 9 cover pictures inside) that opens in any browser without login or internet; link on Marketing → Tools, or /tools/book-cover-designer.html |

## R60. Old daily sales report (DSR) brought into the CRM as leads (26 Nov)

"This is daily sales report of a team; I think its lead report in there old style now we have to pull this record to
our CRM. Kindly check and proceed."

The DSR has two sheets: **Field Visit Report** (216 school visits by Viren, Pramod, Vinay, Roshan, Harshal, Rohan;
Oct 2024 – Mar 2026) and **Order** (2 orders: Nityanand Preschool PO/2627/01, Elite Kids Preschool PO/2627/02, with
payments). Owner's choices: rows without mobile / contact **imported anyway** ("Not recorded", mobile blank for the rep
to add); **all stay leads** (no opportunities; Hot / Warm / Cold kept in the remark); **no follow-up for old data**;
loaded with a **ready file through Leads → Upload leads**.

| Change | Status | Notes |
|---|---|---|
| **"Old records" upload** (same Upload leads button, sheet "Old records") | ✅ | Admin / Director / Sales Head. Each school → lead, status Contacted, dated on its visit date, no follow-up date or to-do; blank contact = "Not recorded", blank mobile allowed; the visit with its remark in the school's history; a repeat visit to the same school is added to that lead; schools already in the CRM skipped; new cities added; rep matched by first name when only one salesperson has it |
| **Lead page without mobile** | ✅ | Shows "Not recorded: please add (Edit)" and hides Call / WhatsApp; saving an edit asks for the mobile |
| **The DSR converted** | ✅ | 214 schools in the upload file (2 rows had no school name); program, fees, call date, Hot/Warm/Cold, client type and source details kept in Remarks; a check list of rows with missing details. Converter: `scripts/dsr-to-old-records.mjs` |
| **Salesperson with no CRM login** (owner, 26 Nov: "if no same name sales person available then he must have left organization or assigned to new role so add this names and keep that entries visible to admin only") | ✅ | Added by the upload as **Former staff** (no login, can't sign in; Settings → Users shows "Former staff"); their schools are seen by **Admin / Director only**; Admin moves them with **Hand over work** or Transfer; giving the record a login (Edit → Active) makes it an ordinary user. Pramod and Roshan were added this way |
| **The 2 orders** in the Order sheet | ⏳ | To be entered as clients with their PO and payments; how, to be decided with the owner (part of old client data, R53) |

## R61. Keep everything safe: rebuild fast if Vercel, Neon or GitHub is lost (26 Nov)

"Keep everything safe and in memory. In any case we lost project on Vercel or Neon or GitHub we would able to make it
faster again."

| Change | Status | Notes |
|---|---|---|
| **Settings → Backup → Download full backup** (Admin / Director) | ✅ | One file with every table and every uploaded file; streamed, so no size limit; also from the command line (`scripts/backup.ts`) |
| **Restore** into a new database | ✅ | `scripts/restore-backup.ts … --wipe`: exact copy, numbers continue; rehearsed 26 Nov (backup → new database → 47/47 tables identical → CRM runs on it) |
| **Disaster recovery guide** | ✅ | `docs/DISASTER_RECOVERY.md` (also Settings → Project documents → Disaster recovery): what lives where, settings to keep, step-by-step for Vercel / Neon / GitHub / everything lost, checks after recovery |
| **Owner's habits** | ⏳ | Weekly backup to a private Drive folder; monthly code ZIP; private note of the Vercel settings (esp. `AUTH_SECRET`, `DATABASE_URL`); two-step login on the GitHub account |

## R62. Preview should show the PDF, not download it (26 Nov)

"In applications when we click preview for quotation or sales order it directly download pdf without showing pdf.
When click preview it should directly show preview."

| Change | Status | Notes |
|---|---|---|
| **Preview opens on screen on phones and in the Android app** | ✅ | Phones and the app can't show a PDF inside a page, so they downloaded it. Now every Preview / View link to a CRM PDF or uploaded file (quotation, sales order PO, proforma, invoice, receipt, credit note, challan, PO template, checklist, bills, client documents) opens the CRM's own viewer: all pages, zoom + / −, Download, Back. Pictures are shown too. Computers keep the browser's own PDF viewer. No app reinstall needed |
| **"Same issue again when click view pdf"** (26 Nov) | ✅ | Two more safeguards: (1) the website itself sends a phone that opens a CRM PDF / file address to the viewer, even if the phone still has the old screens loaded; (2) the CRM notices when a newer version is live and reloads itself (on coming back to the screen with no pop-up open, or on the next page change; once per version). If the app still downloads once: close it fully and open it again |

## R63. Automatic WhatsApp payment reminders to clients (5 Dec)

"Now client wants whatsapp payment reminder to client."

Owner's choices: **fully automatic** (the CRM sends by itself through the WhatsApp Business API), schedule **3 days
before the due date, on the due date, then weekly** while unpaid. (Before this: a manual "Send reminder" button per
invoice that opens WhatsApp; it stays.)

| Change | Status | Notes |
|---|---|---|
| **Automatic reminders** (daily ~10:00 AM, Vercel Cron) | ✅ | 3 days before due, on due date, every 7 days overdue; one message per school with all its unpaid invoices (total, invoice numbers, how late, PDF link, contact); to the payments contact or the school's mobile; cheques waiting to clear / payments awaiting approval not counted; never sent twice; failed ones retried next day (3 tries); logged in the school's activity |
| **Settings → WhatsApp reminders** (Admin / Director / Sales Head) | ✅ | Connected / daily run / switched on checklist; schedule; Send a test message; Reminders sent (PDF / Excel); setup steps with the template text for Meta |
| **Pause per school** | ✅ | Client → Invoices & payments → "Automatic WhatsApp reminders: Pause / Turn on" |
| **Switch** | ✅ | Settings → Features → "Automatic WhatsApp payment reminders", **off** until WhatsApp is connected |
| **WhatsApp Business API account** | ⏳ | Client: Meta Business account, WhatsApp number, approved "payment_reminder" template, token → Vercel (docs/WHATSAPP_SETUP.md) |

## R64. School login and student / parent login (app and web), LMS; access given from the CRM (5 Dec)

"Now the another requirement. 1. School login App and web 2. Student/parent login APP and web. On this data and LMS will
run as per requirement. All access and authorisation will be given from CRM."

Owner's choices: school sees **orders / delivery / invoices, manages students & classes, teachers & progress, marketing
& support**; students / parents get **digital books & lessons, activities / quizzes / worksheets, homework &
announcements, attendance & report card**; parent login by **mobile OTP and password**; **LMS content files exist**
and will be uploaded. Built in phases; one website and one app, each person sees only their own home after login.

| Phase / change | Status | Notes |
|---|---|---|
| **A. School portal** (`/portal`, web and the Android app) | ✅ | School logins created in the CRM (client → **School portal**): switch on / off per school, choose sections (Orders & delivery, Invoices & payments, Documents, Marketing material, Support), Add school login (login ID + password shown once, Share on WhatsApp), Reset password, Switch off. School sees only its own orders (step by step), invoices / receipts / quotations (PDF), amount due, documents, marketing material and the ID card / book cover designers, raises support requests (to-do for its salesperson, answered from the CRM). New password at first sign-in; 5 wrong tries lock 15 min. A school login can't open any CRM page. Switch: Settings → Features → School portal |
| **B. Students, parents, teachers** | ⏳ | Classes / divisions, students (form or Excel), parent logins (password + WhatsApp OTP), teacher logins, student limit set from the CRM, parent consent |
| **C. LMS content** | ⏳ | Content library in the CRM (class → book → lessons: PDFs, videos, activities) matched to the kit bought; progress |
| **D. School activity** | ⏳ | Homework, announcements, attendance, report cards, quizzes / worksheets, notifications |
| Before real parents use it | ⏳ | Paid hosting (Vercel Pro, Neon paid), file storage for content (Cloudflare R2 / Vercel Blob; videos on YouTube unlisted / Vimeo), privacy policy and parent consent (DPDP Act 2023) |

## R65. Skill for Wonder Learning colour theme in PPT (8 Dec)

"Create skill for wonderlearning color theme for PPT."

| Change | Status | Notes |
|---|---|---|
| **Claude skill "wonderlearning-pptx"** | ✅ | Makes any PowerPoint deck in the brand: Wonder purple, the logo's six puzzle colours (rainbow band, card strips, charts), logo on cover / footer / closing, Office-safe fonts (Century Gothic + Calibri; Quicksand + Figtree optional), company contact on the last slide. Layouts: cover, section, bullets (+ picture), cards, big numbers, two columns, table, chart, thank-you. Kept in `.claude/skills/wonderlearning-pptx/` (used automatically in this project) and sent as `wonderlearning-pptx.skill` to add to the Claude account |

## R66. PO value vs cheques, quotation value, done to-dos, client leads, school logo (8 Dec)

"While sending PO template we should know quoted amount. Also total of CDC and PDC should match total of PO value,
unless PO template should not generated. Quotation value should display at given SS in Quotation section. In to do
list if task is mark completed then still it is visible there. If lead is converted to client then remove it from
lead. In documents of client add logo, and this logo will reflect everywhere where school logo is needed."

| Change | Status | Notes |
|---|---|---|
| **PO template: quoted amount and payment check** | ✅ | Each kit shows its quoted rate per kit and kits × rate; a box shows PO value, cheques / payments total and the difference. **Save (which makes the PO template) stays blocked until the CDC / PDC / DD / NEFT rows add up to the PO value** (to the rupee); the server refuses it too |
| **Quotation value on the quotation card** | ✅ | "Quoted: LKG Kit ₹3,000/kit · …" and, once the PO template has kits, "PO value ₹…" |
| **Completed to-dos hidden** | ✅ | Calendar and list show only open to-dos; **Show completed** brings done / cancelled ones back |
| **Client's lead leaves the lead list** | ✅ | A lead whose school became a client is no longer under Leads → All (or in its export); still under **Converted** and on the client's history |
| **School logo in client Documents** | ✅ | Documents tab → School logo: Upload / Replace / Remove (PNG or JPG, 2 MB). The same logo is used on the PO template, the school portal and the ID card / book cover designers |

## R67. School payment ledger in our format, with logo (14 Dec)

"Attached is Wonder Learning ledger format. Logo is missing here, please add logo and make our ledger format like this."
(Wonder_Learning_School_Payment_Ledger_One_Page.docx)

| Change | Status | Notes |
|---|---|---|
| **School Payment Ledger PDF** | ✅ | A client's ledger **PDF** (client → Ledger tab, or Ledger → pick a school) is now the owner's one-page format, landscape, with the **Wonder Learning logo** added at the top left: company name and address (Settings → Documents, receipt address), SCHOOL PAYMENT LEDGER \| ACCOUNT STATEMENT, "To," school name, address and contact no., date and period; table Sr. No. / PO No. / Payment Date / Payment Mode / Cheque No. or UPI Transaction ID / Amount Received; Total PO Value, Total Payment Received, Total Outstanding; the note, Remarks if any, For Wonder Learning India Pvt. Ltd. and Authorized Signatory |
| Rules | ✅ | Only money actually received (approved; cheques once cleared, so PDCs in hand are not listed). PO value = orders not cancelled (incl. GST) in the period or paid in it; credit notes shown as "Less" only if any. **Excel** stays the detailed debit / credit ledger |

## R68. Products class-wise: MRP, rock-bottom and selling price; compulsory and optional items; support services (14 Dec)

"1. Support services are same for every class and it depends on how many products they bought or order value, so
there will be check box to select while quotation. 2. In every class compulsory item is mandatory and rest other
items are optional/add-on. 3. We will just add products class wise and editable MRP and Price at admin login only and
will reflect at every user." Answers: three columns: **MRP** (fixed, only Admin and Director edit), **Rock bottom
price** (fixed, only Admin and Director edit; shown only to sales and staff, never on the quotation or any document
for the client), **Selling price** (filled by Admin / Director, editable by everyone down to the rock bottom price).
Optional items unticked by default. Support services have a price (MRP) but are free: MRP shown, selling price nil.

| Change | Status | Notes |
|---|---|---|
| **Products class-wise** (Settings → Products) | ✅ | Sections Class kits / Add-on items / Support services. Each kit lists its items in groups with **MRP, Rock bottom, Selling price** and **Compulsory / Optional**; the kit's prices are the totals of its compulsory items. Every office user can open the page (read-only); **only Director and Admin can add or change** (the Sales Head no longer can) |
| **Quotation prices** | ✅ | MRP is fixed from Products. Selling price starts at the Admin's price and can be changed by anyone, but **not below the rock-bottom price** (shown in red on the screen; the server refuses it too). Rock bottom shows only on the CRM screens, never on the quotation, PO template, checklist, orders or the school portal |
| **Compulsory and optional items** | ✅ | On a quotation (Kit items & add-ons) compulsory items are always ticked and can't be taken out; optional items start **unticked**; ticking one adds its MRP, selling and rock-bottom price. Only ticked add-ons print on page 2, the checklist and the PO template. Other add-on products can still be added |
| **Support services** | ✅ | The 10 services from the quotation's Support & Services list added as products (MRP to be filled by Admin). On a quotation: **Support services** checkboxes (Tick all / Clear). They print in the price table under "Support & Services (complimentary)" with their **MRP** and price **Nil**, and on page 2 |

## R69. Replace all products with the One Box 2027-28 checklist (14 Dec)

"This is mixup now. Remove all old products and add this product." (Wonder_Learning_One_Box_Checklist_2027-28.xlsx)

| Change | Status | Notes |
|---|---|---|
| **All old products removed** | ✅ | The Kit Cost kits, the 10 other books and the earlier support services are gone from Settings → Products. Quotations, orders and invoices already made keep their own lines; leads / deals interested in an old class kit now point to the new kit of the same class; old stock items without stock are hidden |
| **One Box products loaded** | ✅ | Play Group, Nursery, LKG, UKG kits with the sheet's groups (Academic Kit, Class Connect Kit, Exploration Box / Home Connect Kit, Common Kit); LKG's 2 and UKG's 6 **optional add-ons** marked Optional; the **6 support services** (Teacher Training, Event Guidelines, Day-to-Day Academic Support, Observation Visits, Daily Teaching Plans, Curriculum & Syllabus Support) |
| Prices | ⏳ | The sheet has no prices: Director / Admin to enter MRP, rock bottom and selling price per item (Settings → Products) |

## R70. Visits by several salespeople; knowing a school was already visited (17 Dec)

"1. Suppose we have one client: first visit done by salesperson one and second is done by salesperson 02, or multiple
visits by multiple salespersons. 2. Suppose in same city one salesperson visited school "A" and at same day other
salesperson came near to that school. How will they know this is already visited school." Owner chose: A (anyone
records a visit on any school) and B ("already visited?" check); phone location (C) not now.

| Change | Status | Notes |
|---|---|---|
| **School visits page** (Sales → School visits; + Add → Log school visit) | ✅ | Look up any school in the company by name, area or city: owner, status, "Visited today by …" / last visit, visit count and visitors; contacts and money stay hidden for others' schools |
| **Log a visit on any school** | ✅ | Date and remarks; saved in the school's history as "School visit by <name>"; the school stays its owner's; the owner gets a bell alert |
| **Recent visits by the team** | ✅ | Today / 7 days / 30 days, Only my visits; PDF / Excel |
| Phone location / schools near me (C) | ⏸ | Not now (owner's choice) |

## R71. Quotation MRP lower than the price when optional items are ticked (21 Dec)

"I have create quotation for play group kit with optional items, but MRP is showing less than selling price. I think
optional items MRP or selling price not added here separately, or it should show separately." (QUO/2026/12/005: MRP
₹1,000, price ₹1,430)

| Change | Status | Notes |
|---|---|---|
| **Add-ons raise the MRP too** | ✅ | Ticking an optional add-on moves the line's MRP and selling price by exactly the add-on's MRP and price, also for a kit whose MRP was typed by hand (no MRP in Products) |
| **Price never above MRP** | ✅ | The quotation is refused (and the price box turns red: "Price is more than the MRP") when price + hidden transport is more than the MRP, or when the kit's own share is more than the kit's MRP |
| **Products need an MRP** | ✅ | An item or add-on with a selling price must have an MRP, and its selling price can't be more than its MRP |
| **Add-ons shown separately on the quotation PDF** | ✅ | Under a kit line with add-ons: the kit with its MRP and price, then "+ School Bag", "+ Student's Diary"… each with MRP and price; the line keeps the total per student (used by the PO template) |

## R72. Quotation: terms from the existing format, checklist for every component, total (22 Dec)

"Existing quotation format (Quotation_Format.docx): take terms and condition from this format. Checklist should be
given for every component selected for quotation. Total quote price should be there in quotation; currently it's not
present."

| Change | Status | Notes |
|---|---|---|
| **Terms from Quotation_Format.docx** | ✅ | Page 1 box ("valid for two weeks subsequent to the date provided above", "sign and send document on the mail address…"), Terms & Conditions (customised stuff below 150 kits **Rs.250/-** per kit), Payment schedule **50% CDC with PO, 25% PDC at delivery, 25% PDC within 45 days**, Notes. Default text and the saved text in Settings → Quotation both updated (migration); still editable there. Signature box reads "Authorized signatory & seal" |
| **Checklist of every quoted kit** | ✅ | Page 2 is now the kit checklist (Sr. No., Item Description, Kit Contents, ✓) for each kit on the quotation: compulsory items plus the add-ons ticked for the school; then other quoted lines and the support services |
| **Total** | ✅ | A **Total** row under the price table (MRP and price of all lines added; support services are complimentary) |
| Kit composition lists of the Word format (Academic / Common / Resource kit, Admin support…) | ⏸ | Not printed: they describe the old kits; the One Box checklist pages show the real contents |

## R73. Number of kits on the quotation (22 Dec)

"Add kit quantity" (so the quotation's Total is the real order value: kits × price).

| Change | Status | Notes |
|---|---|---|
| **No. of kits per quotation line** | ✅ | Optional; filled from the deal's quantity when more than 1; on every line or on none. The editor shows "Total quote value (kits × price): 70 kits · ₹…" |
| **PDF: Kits and Amount columns** | ✅ | When given: No. / Description / MRP / Price / kit / Kits / Amount, and **Total quote value** (kits and ₹). Without kits: the R72 Total of the prices |
| **Quotation card and PO template** | ✅ | Card shows "Quote value ₹… (N kits)"; the PO template's quantities start from the quotation's kits |
