# Business rules and decisions

How the CRM behaves and why. This is the reference for "what should happen when…". If a rule changes,
change it here in the same commit as the code. Requirement numbers (R…) point to `REQUIREMENTS.md`.

## People and roles

| Role | Sees | Can also |
|---|---|---|
| Director | Everyone's data | Users (incl. Directors), products, states/cities, quotation text, features, targets, money corrections |
| Admin (Gautami) | Everyone's data | Same as Director |
| Sales Head (Viren) | Everyone's data | Targets, money corrections, assign work to anyone in sales (sees products and prices; can't change them, R68) |
| Sales Manager | **Only their own** leads, opportunities, clients, to-dos | Assign work only to themselves |
| Sales Executive | **Only their own** | Assign work only to themselves |
| Production (R54) | **Only Inventory & production** (production orders, stock, movements) | Start / mark ready production orders, stock adjustments; every other page sends them back to Inventory |

- Code: `src/lib/permissions.ts` (who may do what) and `src/server/access.ts` (what each person sees).
  These are the only places with these rules (R3, R4).
- **"Assigned to"** always means the salesperson responsible. **"Owner"** only means the school's owner (R20.2).
- Login: 5 wrong passwords lock the account for 15 minutes; "Forgot password" sends a one-hour reset link
  once email is set up (until then, an Admin resets it in Settings → Users). Deactivated users can't log in,
  but their records stay. **Hand over work** moves a leaving person's open items to someone else (R19 A4, A5).

## Lead → opportunity → client

1. **Lead** (school not yet a customer). Status: New → Contacted → Qualified, or Disqualified (reason from
   the Lost list). Saving a lead creates its first follow-up task. Logging an interaction moves New → Contacted.
2. **Convert to opportunity** (a lead that was already sent a quotation starts at **Proposal Sent**, R33): button on the lead, in the leads list, or tick it after logging an interaction.
   Saving a lead as **Qualified** converts it automatically. The person must choose the **Category
   (Hot / Warm)**, which belongs to the opportunity, not the lead (R16.1). Only **Hot or Warm** is offered at
   conversion (R34); **Cold** can still be set later on the opportunity if the deal cools down.
3. **Opportunity stages and probability:** Interested 20% → Demo Scheduled 35% → Proposal Sent 55% →
   Negotiation 75% → Won 100% / Lost 0%. Won and Lost are final. Lost needs a reason + remarks.
   Proposal Sent and Negotiation create a follow-up in 2 days. Sending a quotation moves the deal to
   Proposal Sent. Pipeline value = the typed **Expected deal value** (deals without one show "no value yet").
4. **Convert to client** on any open (or won) deal → the deal is marked **Won** on the way (R43) and the client starts in
   **Onboarding**, then **Active** when onboarding is marked complete. A lost deal can't be converted. **Remove client**
   (Admin / Director, R43) undoes a mistaken conversion while the client has no orders, invoices, payments, dispatches or
   renewal deals: the client is deleted, its history and quotations move back to the deal, the deal reopens at the stage
   before Won, the lead stays.
5. **Renewals:** each financial year (April – March), clients who ordered get a "Renewal: FY …" opportunity for the
   next financial year, valued at this year's orders, to close by 31 March (switchable feature) (R32).
   A renewal is a new deal for the **same client**: when won, its sales order and invoices are made on that client's
   page. **Money still owed on earlier invoices stays on those invoices** (it is not cleared, moved or added to the
   new order): it keeps showing in Outstanding, the client's ledger (as the next year's opening balance) and the
   ageing until paid; a renewal is not blocked by it. Payments are recorded against the invoice they pay.

Mobile numbers are **exactly 10 digits** (R41): the box takes only digits and stops at 10; a pasted +91 or leading 0
is dropped; leads, clients, contacts, users and the Excel upload all check it. Existing numbers were tidied to 10
digits where possible.

Duplicates: a new lead with the same mobile, or the same school name in the same city, as an existing lead or
client shows a warning (the user may still save). The Excel upload skips same school name + mobile.

**School visits (R70, `src/server/visits.ts`, switch "Shared school visits"):** everyone except Production can look up
any school (lead, deal or client; by name, area or city) and see only its **name, area, city, status, owner and
visits** (count, last visit date and by whom, visitors); its page link shows only if the normal visibility rules allow.
Anyone can **log a visit on any school** (date today or up to 30 days back, remarks): it is a School visit activity
"School visit by <name>" on the school (client if it is one, else its open deal, else the lead); the school keeps
its owner; a New lead becomes Contacted. Visits of a school's lead, deal and client count together. The owner gets
a bell alert for others' visits in the last 3 days. The **Recent visits** list (and its PDF / Excel) shows every
visit in the company for Today / 7 / 30 days.

## Products

- The catalogue (R69, "One Box Solution 2027-28") is **one kit per class** (Play Group, Nursery, LKG, UKG) with its
  groups as on the owner's checklist; LKG and UKG have **optional add-ons** (Hindi books, cursive, phonics reader…);
  plus **six support services** for every class. All earlier products were removed (old lists in `PRICING.md`,
  `OLD_PRICE_LIST.md`). Leads and deals interested in an old class kit now point to the new kit of the same class;
  quotations, orders and invoices already made keep their own lines.
- **Prices:** the checklist has none; the Director / Admin enter each item's MRP, rock-bottom and selling price in
  Settings → Products. Until then a kit line on a quotation has no price filled in and no lower limit.
- A kit's items can carry their own price (`Item | school price | MRP` in Settings → Products); the Nursery kits do.
  These let a quotation take items out of a kit. A kit's **contents** (groups and items, as on the client's checklist) print on the
  **kit checklist PDF**; the PO says "Material Exclude: Refer Checklist" and the checklist goes with it.
- Kit qty on quotations, POs and orders = number of students (kits). Adding a product to a quotation fills in
  its MRP and price; both can still be changed by hand. GST 0% (educational material).
- Products added in Settings → Products with contents get a K-code (kits), support services an S-code, others a P-code.
- **R68 prices:** every product has **MRP**, **rock-bottom price** and **selling price**; only **Director and Admin**
  add or change products (every office user sees them). A kit's items are each **compulsory** or **optional**, with
  their own three prices; the kit's prices = totals of its **compulsory** items. **Support services** (category
  "Support service") have an MRP but selling price always nil.
- **On a quotation:** the MRP of a product line is fixed (product MRP + ticked add-ons). The selling price starts at
  the product's (+ add-ons) and anyone may change it, but **never below the rock-bottom price** (product rock bottom
  + add-ons' rock bottom; no limit while none is set). Compulsory items can't be taken out; optional items are out
  until ticked. Rock bottom is never printed or shown to the school.
- **R71:** ticked add-ons add their MRP as well as their price (a kit with a hand-typed MRP moves by the same amounts).
  The price the school sees (price + hidden transport) may **never be more than the MRP**, and the kit's own share
  (line price − add-on prices) not more than the kit's MRP (line MRP − add-on MRPs). In Products every priced item
  needs an MRP and its selling price ≤ MRP (support services excepted: price always Nil). Ticked support services print with MRP and
  price "Nil" (stored on `Quotation.services`).

## Quotations, PO and orders

- Quotation from a **lead** (not yet converted or disqualified), an opportunity or a client. A lead's
  quotations move to its opportunity when it is converted; sending one moves a New lead to Contacted (R28).
- **Transport** depends on the school's location and is not part of any kit. On a quotation, type the
  transport per kit on the line(s) you choose: it is added into that line's price and is **never shown** to the
  school (quotation, PO template, sales order, proforma, invoice, receipt all show only the total price). It is
  stored separately for our reference (R29).
- **Changing a kit for a school** (R29): on a kit line, "Change kit items" lets you untick items (taken out) and
  add optional items. MRP and price go down/up by those items' prices (a hand-typed price keeps its difference);
  the line text says "without …; with …"; the kit checklist sent with the PO leaves the removed items out and
  lists the added ones under "Added for this school".
- **Quotation page 2** (R49) lists **only what is quoted**: each quoted kit with its groups and items (removed items
  left out, added items under "Added for this school"), two kits per page, then the other quoted lines under
  "Also quoted". The Settings → Quotation page 2 text prints only when a quotation has no lines.
- **Quotation PDF (R72):** page 1 price table ends with **Total** (all lines' MRP and price added; services are
  complimentary; R73: with No. of kits on every line, Kits and Amount columns and **Total quote value** = Σ kits ×
  price incl. hidden transport, the PO template's quantities start from them); page 2 is the kit checklist of every quoted kit (compulsory + ticked add-ons), then other lines and
  support services; page 3 terms / payment schedule (50% CDC with PO, 25% PDC at delivery, 25% PDC within 45 days) /
  notes from Settings → Quotation (default = Quotation_Format.docx).
- Quotation lines: products from the list; **MRP fixed, selling price editable down to rock bottom** (R68),
  no discount column, GST % per line; validity days (default from Settings → Quotation). After the
  validity date it shows **Expired**, and a follow-up is booked the day before.
- Drafts and **sent quotations can be edited** (same number; editing a sent one is noted on the timeline and it should be sent again), until a **sales order is made from it**; then it is fixed and **Revise** makes a new version (R46). Only drafts can be deleted.
- **PO flow:** send the school a **PO template** in the client's PO format, made from the sent quotation and
  the details typed in "Send PO template" (kits, requisitioner, expected delivery, ship via, shipping terms,
  remarks, customisation YES/NO, advance cheque/DD plan). From page 2 it carries the checklist of the **selected kits
  only** (R48): a kit is selected by its tick, by default the kits with a quantity (every kit while no quantity is
  typed); each item has a tick too, and the pages print only the ticked items with a ✓. "Material Exclude" lists
  items taken out on the quotation and items unticked on the PO; saving fills the deal's expected value
  (kits × rate) when it's empty (R33). **School logo** (R51): if the school sent its logo, upload it in "Send PO
  template" (PNG or JPG, up to 2 MB); it prints top left on page 1 of its PO template. One logo per school, kept on
  the lead and the client, so later PO templates (repeat orders, renewals) have it too; Replace / Remove there → the school signs, stamps and sends it back (or sends its own PO) →
  **Convert to PO → Upload received PO** on the quotation (R50): the school's PO number (required), date and file
  are stored on the quotation, which then shows **PO received** → **New sales order** lists **only quotations
  converted to a PO** (no blank orders): the order is filled with the kits, PO number and date, and the PO file
  goes onto the order by itself. The PO number
  shows on the sales order, proforma and invoice. The sales order shows the quotation's creation time
  (date + H:M:S AM/PM) (R16.10, R17).
- **Dispatch** in one or more lots with transporter/docket, a challan PDF, and **Mark received** with proof.
- **Order tracker** (R56, Operations → Order tracker): each received PO without a sales order, and each sales order,
  as PO → Sales order → Production (when inventory is on) → Dispatch → Invoice → Payment. Stage: Make sales order ·
  In production (production open and kits still to send) · To dispatch · In transit (all sent, a lot not received) ·
  To invoice · Payment due · Completed · Cancelled. "Late" = days past the order's deliver-by date while kits are
  still to send (for a PO without a sales order: days since the PO). Open orders first, most late first.
- **Inventory & production** (R54, switch in Settings → Features; menu → Operations → Inventory & production):
  - **Stock items** are made by the CRM from Settings → Products: every finished **kit**, every **item** inside the
    kits, and the other books. Items in a kit's **Class Connect** section (the class books / notebooks) are separate
    for each class ("LKG – Book 1 to 9"); everything else (bag, diary, flash cards…) is shared by all kits. Paper, ink
    and other raw material are not tracked. One store.
  - **Production order** (PRD/YYYY/MM/NNN): made by itself when a **sales order** is created (i.e. from the school's
    received PO), with the kit lines and the items one kit needs (the quotation's kit changes applied: removed items
    out, added items in). While "To start" it follows changes to the order; cancelling the order cancels it. Orders
    made before inventory: **Make production order** on the order (Admin / Sales Head). Status: To start →
    **Start production** → **Mark ready** (or Cancel). **Mark ready** (R55) opens a list: **Everything is ready**
    finishes all kits left with their items as listed; or change the **kits finished now** (fewer: the order stays In
    production for the rest, finished in batches) and the **items taken out** (worked out from the kits, editable for
    extra / less used) and **Save this list**: all stock changes at once. Kits add to stock, items come out (a warning
    if items are short; stock may then go below zero). **Undo finished** reverses every finished batch; an order with
    finished kits can't be cancelled until they are undone.
  - **Dispatch** takes the finished kits (and items / books sold on their own) out of stock; deleting a challan puts
    them back. A **replacement** lot takes out what is chosen: the whole kit or one of its items (e.g. bags).
  - **Returned / damaged material** (Report problem): "Did it come back to our store?" No / as **good stock** / as
    **damaged stock**, as the whole kit or one item. Damaged stock is kept apart and is not free to use.
  - **Adjust** (production team, Admin, Sales Head; others only view): opening stock, add, remove (with a reason), set
    aside as damaged, damaged → good, write off damaged; and a **reorder level** per item.
  - **Free** = kits: in stock + in production − still to dispatch; items: in stock − needed by open production orders
    − still to dispatch. **Short** when free is below zero; **Low** at or below the reorder level.
- **Marketing material** (R53, switch in Settings → Features): menu → Marketing material. Admin / Director / Sales
  Head add items (title, category: Presentation, Brochure, Video, Animation, HTML file, PDF, Other; description) as a
  **file up to 4 MB** (PDF, PowerPoint, picture, video, HTML, ZIP) or a **Google Drive link** for big files, and edit /
  remove them. Everyone can open, download, share on **WhatsApp** or copy the link. Files are sent as a private link
  (`/m/…`, opens without login; a changed link is refused; removing the item stops it); Drive items send the Drive
  link (set Drive sharing to "Anyone with the link"). HTML files open in a sandbox with no access to the CRM.
- **Design tools** (R57, part of Marketing material): Marketing material → **Tools** → ID card designer. Everyone who
  sees Marketing can use it. The school list shows the user's own leads and clients (all for Admin / Director / Sales
  Head); picking one fills its name, address (or area, city) and mobile, and the logo saved for its PO template (R51)
  if any. Nothing typed or uploaded in the designer is saved; pictures are made in the browser. Designs live in
  `src/lib/designs/` (one list per design type, so new types can be added); the separate file
  `public/tools/id-card-designer.html` is built from the same code (`npm run designer:build`; a test fails if it is out
  of date) and opens without login.
- **Preview on phones / in the app** (R62): a link that opens a CRM file in a new tab (`/api/…`, no `download`) goes
  to `/view?src=…` on Android / iPhone / the app (`src/components/preview-links.tsx`, rules in
  `src/lib/file-preview.ts`): PDFs drawn with PDF.js (`public/pdfjs/` worker = the installed `pdfjs-dist`), pictures
  shown, anything else offered as Download. Computers open the file directly as before. Only the CRM's own `/api/…`
  files can be shown, for a signed-in user. Also in `src/auth.ts`: a phone opening one of the previewable file
  addresses (`PREVIEWABLE`: quotation / PO / proforma / invoice / receipt / credit note / challan / checklist /
  uploaded files; not exports, templates, backup) as a page is redirected to `/view` (unless `download=1`).
- **New version reload** (R62, `src/components/version-watch.tsx`, `/api/version`): when a newer version is live,
  the CRM reloads itself once: on coming back to the screen with no pop-up open, or on the next page change.
- **PO template payments** (R66, `src/lib/po-check.ts`): PO value = Σ kits × quoted rate per kit (as printed on the
  PO). The advance rows (CDC / PDC / DD / NEFT) must add up to it (difference under ₹1); until then the PO template
  can't be saved (screen and server), so it can't be previewed, downloaded or sent. Kits must be entered for at least
  one line. The quotation card shows each kit's quoted rate and, once saved, the PO value.
- **Leads list** (R66): "All" leaves out leads whose deal became a client (they are under Clients); "Converted" shows
  them. Same for the leads export.
- **To-do** (R66): completed and cancelled to-dos are hidden on the calendar and list unless **Show completed** is on.
- **School logo** (R66): one logo per school, kept on its client and lead (`src/server/school-logo.ts`); uploaded from
  the client's Documents tab or the PO template window; used on the PO template, the school portal header and the
  designers.
- **School portal** (R64, phase A; switch Settings → Features → School portal). Portal logins are `PortalUser` rows
  (kind School login now; Teacher / Parent later), separate from staff `User`s; they sign in at `/portal/login` with
  login ID or mobile + password (provider "portal" in `src/auth.ts`), 5 wrong tries lock 15 minutes, a new / reset
  password must be changed at the next sign-in. A portal login reaches only `/portal`, `/api/portal/…` and `/view`
  (everything else redirects to `/portal`); staff opening `/portal` go to the CRM. Given from the client page →
  **School portal** by Admin / Director / Sales Head (the salesperson sees it): portal on / off for the school
  (`Client.portalEnabled`: off stops all its logins at once), sections (`Client.portalSections`, list in
  `src/lib/portal.ts`), Add school login (login ID like `sunshinekids.104`, password shown once and shared on WhatsApp,
  stored only as a hash), Reset password, Switch off; each change is on the client's timeline. The school sees only its
  own records (`src/server/portal/school.ts`): order tracker steps (without internal notes), issued invoices with
  amount due (cheques not cleared and payments awaiting approval not counted), approved receipts, sent quotations (PDFs
  through the existing share links), documents (`/api/portal/files/<id>`, own school only), marketing library and the
  designers. **Support requests** (`SupportRequest`): saved, a HIGH to-do for the school's salesperson ("Support
  request #N – …") and a timeline note; answered / closed / reopened from the School portal tab, which completes the
  to-do; the answer shows in the portal.
- **Automatic WhatsApp payment reminders** (R63, `src/server/finance/reminders.ts`): daily (Vercel Cron, ~10:00 IST,
  `CRON_SECRET`) for invoices with something still payable (balance − cheques waiting to clear − payments awaiting
  approval) whose school isn't paused. Schedule: due − 3 days (if not before the invoice date), the due date, due + 7,
  + 14…; the reminder for the latest schedule date ≤ today is sent unless already sent for that invoice and date (so a
  missed day catches up once). One message per school with all its payable invoices (Meta template
  `payment_reminder`, 6 values) to the payments contact's mobile, else the school's; no valid mobile = logged as not
  sent. Failed sends retried on later runs up to 3 times. Each run writes `PaymentReminder` rows and a WhatsApp
  activity on the client (by the client's owner). Off by default (Settings → Features); needs `WHATSAPP_TOKEN` and
  `WHATSAPP_PHONE_NUMBER_ID`. Pause / Turn on per school and the log: Admin / Director / Sales Head.
- **Backup** (R61, Settings → Backup, Admin / Director only): one gzipped file with every database table (all
  records, users with scrambled passwords, settings, every uploaded file). Restore only into a new / emptied database
  (`scripts/restore-backup.ts`, `--wipe`), never merged into live data. Steps: `docs/DISASTER_RECOVERY.md`.
- **Old records** (R60): Leads → Upload leads with a file whose sheet is "Old records" (columns: School Name*, Contact
  Person, Mobile Number, State*, City*, Area/Location, Current Publication/Curriculum, Current Student Strength, Lead
  Source, Reference Name, Assigned To*, Visit Date, Remarks). Admin / Director / Sales Head only. Each school becomes a
  lead with status **Contacted**, added on its visit date, **no follow-up date and no to-do**; contact "Not recorded"
  and mobile blank are allowed (the lead page asks to add the mobile; Edit requires it); the visit (and remark) is a
  School visit in the history on that date, by the rep; a later row for the same school (same name + mobile, or name +
  city without mobile) adds its visit to that lead; a school already in the CRM is skipped, so the same file can be
  uploaded again; Assigned To matches the full name or a first name only one active salesperson has. **A name with no
  CRM user** is added as **Former staff** (inactive, no usable login, email "...@old-records.invalid"); later rows with
  that name use the same record. Leads of former staff are seen by **Admin / Director only** (`leadScope` /
  `activityScope` in `src/server/access.ts`); the Sales Head and team see them once Admin hands them over (Settings →
  Users → Hand over work, or Transfer on the lead). Making a former-staff record Active (with a real email and password)
  turns it into an ordinary user. A DSR is
  converted with `node scripts/dsr-to-old-records.mjs`.
- **Book covers** (R58, same Tools tab, "What to design"): the client's UKG covers (Book 1–9, back + front) with
  Wonder Learning's logo box (front) and logo + address (back) painted out; the school's logo and name go in the front
  box, its logo, name, address and phone on the back. **No logo uploaded:** no initials on covers; the front box shows
  the name alone (larger) and the back starts with the name (ID cards still show initials). Pictures: `public/designs/covers/` (made from the client's PDF
  at 120 dpi; a new class = its compressed PDF → same clean-up → a list in `src/lib/designs/book-covers.ts`). Covers
  are also in their own file `public/tools/book-cover-designer.html` (R59, pictures inside, about 4 MB). Saved as JPG (a PNG would be several MB).
- **Mandatory client documents** (R53): Settings → Documents → "Mandatory client documents" (one per line; a starting
  list until the client sends theirs). Each client's Documents tab shows "x of y received" with a bar, a tick per
  document received (matched by document type) and **Upload** on each pending one; the tab and the client header show
  the count. Clients list: a "Documents x/y" tag and a **Documents pending** filter; dashboard (Service & delivery):
  clients with documents pending and documents to collect. The required names are also offered as document types.
- **Material problems** (R53): on an order, **Report problem** (or **Problem?** on a challan): kits **short** (not
  received), **damaged or wrong**, or **returned by the school**, with the order line, kits affected and what exactly.
  Settled one of three ways: **Send replacement** (a replacement challan, marked "Replacement", printed with
  "(replacement: …)"; it doesn't count against the order's kits); **Refund / adjust** (Admin / Sales Head only: a
  credit note on the order's invoice, or "money paid back" with a note; suggested amount = kits × rate); or **Close**
  with a note. Deleting the replacement challan or the credit note opens the problem again. Open problems count on
  the dashboard (Service & delivery → Material problems).

## Money

- **Invoice** from a sales order. Due date = invoice date + 45 days by default (editable per invoice). States: Unpaid →
  Partially paid → Paid, or **Overdue** once past due. Cancelling an invoice is a finance-role action.
- **Payments** can be in any number of instalments. A **partial** payment asks for the **next promise date**,
  which becomes a collection follow-up in To-do (R16.3).
- **Accounts approval (R36):** a payment (or advance) recorded by anyone other than Accounts (for now Director /
  Admin, `canApprovePayments`) waits as **Awaiting approval**: it doesn't count as received, has **no receipt
  number and no receipt**, but its amount can't be recorded again. Accounts **approves** (counts; next receipt
  number; deposit-cheque reminder for cheques; "Send receipt" to-do for the recorder) or **rejects** with a reason
  (never counts; to-do for the recorder, who may delete their entry). Accounts' own entries count at once. Switchable
  in Settings → Features.
- **Counted as received** only when approved **and** status is **Received** or **Cleared**. Cheques (Cheque, CDC, PDC) start
  **In hand** → **Deposited** → **Cleared** or **Bounced**; in hand/deposited cheques show as "pending";
  a bounced cheque makes the amount due again (urgent follow-up). A "Deposit cheque" reminder appears on
  the cheque date. If cheque tracking is switched off, cheques count immediately.
- **Receipts** (client's format) show the whole order: Total PO Value, everything received on it so far
  (including this payment, even while its cheque clears) and the balance due (after credit notes).
  "On account of" says "Student Book Set" for kit orders ("Advance – …" for advances).
- **Advance** on a sales order (before invoicing) gets a receipt and comes off the invoice automatically
  when the order is invoiced. **Proforma invoice** can be printed from the sales order.
- **Credit note** reduces an invoice's balance (returns, discount, write-off).
- **Ledger:** invoices = debit, payments and credit notes = credit, by financial year (April–March) or
  custom dates, one client or all.
- **School Payment Ledger PDF** (one client's ledger PDF, R67): lists only money received (approved; cheques once
  cleared) on the orders in it. Orders = not cancelled, dated in the period or paid in it. Total PO Value = those
  orders incl. GST; Outstanding = PO value − credit notes − received (same as the receipt).
- **Ageing:** not yet due / 1–30 / 31–60 / 61–90 / over 90 days late. **Expected collections:** by promise
  date if given, else due date: late, this week, rest of month, later.
- **Money corrections** (cancel invoice, delete payment, credit notes, clear/bounce cheques) are only for
  Director, Admin and Sales Head (`canManageFinance`) (R19 A2).
- GST: education products are usually 0%; the rate is kept per line so other rates work.

## Expenses and advances (R37)

- Anyone can add their own work expenses. First question: **is the bill available?** Yes → bill photo / PDF (up to
  4, 4 MB each; phone photos are shrunk). No → a description of the expense and why there is no bill (R38).
  Who paid: **own money** (paid back after approval), **from advance**, **company credit card** (never paid back or
  counted against an advance), or **company account** (entered by Accounts).
- **Approval is by the Director (R38)**, for everyone's expenses including Admin / Accounts. **While no Director
  login exists, Admin approves** (`canApproveExpenses`); once a Director is active, Admin's own expenses wait for the
  Director too. The approver's own entries count at once. Rejection needs a reason (→ to-do for the person).
  Accounts (Director / Admin, `canManageExpenses`) see everything, pay back and manage advances. Employees see only
  their own expenses.
- **Pay back**: Accounts marks a person's approved own-money expenses as paid (date, reference). Paid-back
  expenses can't be deleted; approved ones only by Accounts.
- **Advances**: Accounts records money given (or returned). Advance with the employee = given − returned − approved
  expenses paid "from advance". If negative, they spent more than given; Accounts settles it (e.g. another advance).
- Lists follow the chosen financial year (by expense date); balances are today's position. Switchable in Settings
  → Features → "Expenses & advances". Numbers E-1, E-2…

## Company accounts (R39)

- A **management view** of the company's money (the CA keeps the official books; every screen exports PDF / Excel
  for them). Accounts only (Director / Admin, `canManageCompanyAccounts`); switchable in Settings → Features →
  "Company accounts".
- **Money accounts**: each bank account, the office cash, the company credit card (and "other"), with an opening
  balance on an opening date. Balance = opening balance + everything in − everything out from that date. A card's
  balance below 0 is what is owed on the card.
- **Every movement belongs to an account**: approved school payments ("Received into", chosen on approval;
  default by mode: cash → cash box, else the first bank; a cheque counts on the day it clears), company and
  company-card expenses, pay-backs, advances given / returned, bill payments, salaries, other money in / out and
  transfers. Anything without an account is listed as **Not assigned** so nothing is missed; Accounts can move any
  entry to another account from the account book.
- **Transfers** between own accounts (cash deposited, card bill paid) are not money in or out.
- **Approval of money going out** follows expenses (R38): supplier bills, salaries and "other payments" entered by
  Admin / Accounts wait for the **Director** (Admin approves while there is no Director login). Rejection needs a
  reason. Nothing counts until approved; **money coming in** ("other money in") needs no approval.
- **Supplier bills** (B-1, B-2…): supplier, their bill no., bill date, due date, what for, amount before GST,
  **GST % (0 / 5 / 12 / 18 / 28)**, photo / PDF. Paid once approved, in one go or in parts, never more than what is
  left. States: Waiting for approval, To pay, Part paid, Overdue (past the due date), Paid, Rejected. A bill with
  payments can't be deleted until its payments are deleted. Bell: bills due within 7 days or overdue.
- **Salaries**: one entry per person per month (a second one is refused); gross − deductions = take-home, which is
  the money out. A person without a login can be typed in.
- **Other money in / out** (M-1, M-2…): in = interest, capital, loan received, refund, other income; out = rent,
  utilities, bank charges, GST / TDS paid, CA fees, loan repayment, owner withdrawal…
- **Company finance overview** (chosen financial year, or From–To dates): money in / out and net (cash basis, by
  the day money moved), month by month, where it came from / went; balances today; **still to come in** (schools'
  invoices, overdue part, cheques not yet cleared, payments waiting approval); **still to pay** (supplier bills,
  overdue / due this week, pay-backs to employees, card dues); **income vs expense** (by the date of the sale /
  spend: invoices before GST less credit notes, plus other income; minus approved expenses, bills before GST,
  gross salaries and other payments; GST, loans, capital and owner withdrawals left out); **GST summary** (GST on
  invoices vs GST on bills).
- **Account book**: one account for the dates chosen, opening balance, each entry with a running balance, closing
  balance; a **Matched** tick per line for checking against the bank statement.

## Transfers of leads and clients (R43)

- Anyone who can see a lead or client can ask to move it to another active salesperson, with a reason. It moves only
  when the **Sales Head, Admin or Director** approves (`canApproveTransfers`); their own transfers move at once. One
  waiting request per record; the asker can withdraw it.
- On approval: a lead moves with its open deal and their open to-dos; a client with its open to-dos and open renewal
  deals. The new salesperson gets a "Taken over" to-do; the record's timeline shows who moved it. A rejection needs a
  reason and gives the asker a to-do. Editing "Assigned to" directly stays an Admin / Sales Head action.
- Switch: Settings → Features → "Lead / client transfer with approval".

## Numbering

- **Receipts:** like the client's receipt book, `117/26-27`: a running number through the financial year
  (April–March), restarting at 1 each April. **Settings → Documents → Numbering** sets the next number to
  continue from their book; the CRM never goes below a number already used (R27).
- **PO numbers:** `PO/2627/93`: given by the CRM the first time a PO template is saved for a quotation (one
  number per quotation, kept if saved again), running through the financial year, with a "next PO number"
  setting. The signed PO uploaded later uses the same number.
- Running numbers per calendar month, restarting at 001 each month: QUO (quotation), SO (sales order),
  PI (proforma), INV (invoice), CN (credit note), DC (delivery challan), e.g. `INV/2026/10/001`.
- Leads L-1001…, opportunities O-2001…, clients C-101….
- ⏳ The client may still give preferred formats for quotation / sales order / invoice ("ranges in sync", R16.8).

## Reminders and messages

- WhatsApp buttons open WhatsApp with a ready message and a private link to the PDF (`/q/`, `/i/`, `/r/`
  links work without logging in, but only with the secret token; `/d/` links for proforma, challan and credit note
  are signed with the app's secret, so a changed link is refused, R48).
- **The document goes with the message (R43, R48):** quotation, PO template, invoice / reminder, receipt, proforma
  invoice, delivery challan and credit note. Phones: the
  share screen opens with the PDF and the message (pick WhatsApp and the chat); the Android app (version 1.3) hands
  them straight to WhatsApp. Computers: WhatsApp Web opens with the message and link, and the PDF is saved to the
  computer to attach with 📎, because no website can attach a file inside WhatsApp Web by itself.
- On a computer they open **WhatsApp Web in one tab**: the first message opens it, every later one reuses that same
  tab (R41). Browsers don't let a website reach a WhatsApp Web tab the user opened themselves, so keep using the tab
  the CRM opened. Phones and the Android app open the WhatsApp app.
- Email buttons appear only when email (SMTP) is set up (`DEPLOY.md`). Replies go to the sender.
- With "several contacts" on, reminders and receipts go to the contact marked **payments contact** by default.

## To-do

Everyone has To-do: automatic school follow-ups plus their own items (Internal Meeting, Document
Preparation, Report / Admin Work, Training, Reminder, Other), with optional time and priority.
Actions: Done (with outcome, optional next date), Postpone (reason, counted), Cancel. Managers who see
everyone can switch on "Show whole team". Opens on the **Calendar** (R30); **List** view is the other button.
Double-click a day (or an hour in the week) to add a to-do there; on phones use the day's + Add. Calendar: month or week (hours 8 AM–8 PM;
earlier/later times sit in the first/last hour); blue = school follow-up, purple = own to-do, red = overdue,
grey = done/cancelled (R28).

## Filters

- Status filters start on **All** (leads, opportunities, reports); the dashboard's "Active leads" link opens Active.
- **From – to date** filter: leads and opportunities by date added, clients by client-since date, outstanding
  by invoice date, To-do list by due date. India time. Exports use the same range and print it under the title.

## Financial year (R31)

- After login everyone chooses the **financial year** (1 April – 31 March, shown as **2026-27**) or **All years**.
  It is remembered on that device, shown in the top bar, and can be changed there any time.
- **Lists follow the year as "alive during the year":**
  - Leads: added during the year, **or still open**, or converted / disqualified during it. A lead added in March
    and still being worked shows in April too.
  - Opportunities and the pipeline: added during the year, still open, or won / lost during it.
  - Outstanding: invoices dated in the year, plus **earlier invoices still unpaid** (still owed).
  - Ledger: its periods (this FY, last FY, this month) are worked out inside the chosen year.
  - Dashboard: in the current year the period buttons work as before; a past year opens on the whole year.
    The top strip (live counts) is always today's position.
  - Exports print the year in their subtitle and use the same rules.
  - To-do is not filtered by year (it's today's work; the calendar moves by date).
- **Clients are never hidden by year** (only schools that became clients after the chosen year). For the chosen
  year each client shows: **Renewed** (ordered this year and last year), **New** (first order ever), **Ordered
  again** (ordered this year after a gap), **Not renewed** (ordered last year, not this year), **No order**,
  with this year's order value (sales orders, not cancelled). Filter chips: Ordered · Renewed · New · Not renewed
  · No order. With All years, the column shows the last year the school ordered.
- A record's own page (lead, opportunity, client) always shows its whole history.
- Renewals, receipt numbers and PO numbers all follow the financial year (R32).

## Dashboard

- Top strip: live counts (active leads → opportunities → open quotations → open sales orders → clients →
  unpaid invoices → to-dos due), each a link.
- **Outstanding by school** (R53, Finance section): open invoice balances added up per school (cancelled invoices
  left out), shown as a pie with % of the total; up to seven schools by name, the rest as "Others".
- **Show** buttons: Sales · Finance · Team & management · Service & delivery (one or several; remembered on
  that device; the export follows them). Period buttons and salesperson/state filters apply to all sections.
- Sales Executives/Managers see only their own numbers.

## Optional features (Settings → Features)

All on by default; switching one off hides it everywhere and keeps data already entered (R19):
advance & proforma · cheque/PDC tracking · credit notes · dispatch & challan · renewals · ageing & forecast ·
targets · several contacts · client documents · quotation validity · shared school visits (R70). New optional features must get a switch
(`src/lib/features.ts`).

## Lists (single source of truth)

Fixed lists live only in `src/lib/constants.ts`: lead sources (Facebook and Instagram are merged into **Social Media**, R28), designations, follow-up types, own to-do
types, competitors (choosing **Other** asks which one, R41), lost reasons, stages + probabilities, payment modes, document categories, contact roles.
States and cities live in the database (Settings → Locations). They start with all 28 states and 8 union
territories and every district of each (R53, `prisma/data/india-districts.txt`); cities added later sit alongside. The form, the Excel template and the upload
read the same lists, so they can't drift apart (R9, R10). An admin can hide or **delete** a city; leads and
clients keep the city they have (R48). The lead **Excel upload adds a city it doesn't know** under a listed state
to Locations by itself (an unknown state is still refused); the lead form still offers only listed cities (R48).
Lead sources include **Direct School Visit** (R48).

## Look and devices

- Look follows the client's prototype (colours, fonts Bricolage Grotesque + Figtree, cards, coloured strips).
- Every screen must work on a computer and on a phone (~390px): no sideways page scrolling, big tap targets,
  pop-ups as bottom sheets on phones (R7, R21).
- Dates always DD/MM/YYYY; money in ₹ with Indian grouping (L / Cr on summaries); "today" is India time.

## Data rules

- **One school, one set of details (R35).** School name, contact person, designation, mobile, email, state, city,
  area, address, curriculum, strength and branches can be corrected from the lead (any status), the opportunity
  window (Edit school details) or the client (Edit details). The change is saved on the lead, its opportunities
  (and renewals), the client and draft quotations. Sent quotations keep what was sent; orders, invoices and
  receipts always read the client's current details. A timeline note records what was corrected.

- No fictional sample data is ever seeded. No passwords or secrets in code or docs.
- Test data was cleared on 1 Oct before client testing (R23) and again on 14 Oct (R43); each time the "Clear test data" page was then removed (R45).
- **Notifications (R45):** the bell lists what needs the person now; read / unread is remembered per person and resets when a line changes. A to-do with a time gives a reminder 15 minutes before it (while the CRM is open). After login and choosing the year, the person sees their overdue and today's to-dos first.
