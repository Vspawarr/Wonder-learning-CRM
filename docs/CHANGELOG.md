# Change log

Every change pushed to GitHub (branch `claude/kind-pasteur-jpzqm5`, which deploys to
wonder-learning-crm.vercel.app automatically). Newest first. **Add an entry with every push**: date, short
commit id, what changed in plain words, and the requirement it answers (R… in `REQUIREMENTS.md`).
`git log --oneline` shows the full list.

## 22 Dec 2026

- `pending` **Number of kits on quotations.** Each line can have its No. of kits; the PDF adds Kits and Amount
  columns and the Total quote value (kits × price); the card shows the quote value; the PO template starts from these
  kits. (R73)

- `bd2f65d` **Quotation format.** Terms, payment schedule (50/25/25) and notes from the owner's Quotation_Format.docx;
  page 2 is the checklist of every quoted kit (with ticked add-ons), then support services; a Total row under the
  price table; "Authorized signatory & seal". (R72)

## 21 Dec 2026

- `539762a` **Quotation MRP with add-ons.** Ticking optional items now raises the MRP as well as the price; a price above
  the MRP (or a kit share above the kit's MRP) is refused; Products ask for an MRP with every price; the quotation PDF
  shows the kit and each add-on separately (MRP and price) under the kit line. (R71)

## 17 Dec 2026

- `9c1ab5e` **School visits shared by the team.** New page Sales → School visits: look up any school (name, area,
  city) to see its owner and who visited it last ("Visited today by …"), log your visit on any school (it stays the
  owner's, who gets an alert), and the team's recent visits with PDF / Excel. Switch in Settings → Features. (R70)

## 14 Dec 2026

- `a87b4f1` **Products replaced with the One Box 2027-28 checklist.** All old products removed; the four class kits
  (with LKG / UKG optional add-ons) and six support services loaded, without prices (Director / Admin enter them).
  Existing quotations, orders and invoices unchanged. (R69)

- `c1dbca8` **Products class-wise with MRP, rock-bottom and selling price; compulsory / optional items; support
  services.** Only Director and Admin change products and prices; everyone sees them. Quotations: MRP fixed, selling
  price not below rock bottom (never printed), optional add-ons unticked by default, support services ticked and
  printed with MRP and price Nil. (R68)

- `180470b` **School Payment Ledger PDF in the owner's format, with logo.** A client's ledger PDF now follows the
  owner's Word format (company name, title, To, payments table, Total PO Value / Received / Outstanding, note,
  remarks, signatory) and has the Wonder Learning logo added. Excel unchanged. (R67)

## 8 Dec 2026

- `c6b9381` **PO template, quotations, to-dos, leads, logo.** PO template shows quoted rates and the PO value and can only
  be made when the cheques add up to it; quotation cards show the quoted rates and PO value; completed to-dos are hidden
  (Show completed); leads that became clients leave the lead list; school logo upload in the client's Documents. (R66)

- `d8e4b23` **Wonder Learning PPT skill** (`.claude/skills/wonderlearning-pptx/`): Claude makes PowerPoint decks in the
  brand colours, logo and layouts. Not part of the CRM website. (R65)

## 5 Dec 2026

- `accc1b3` **School portal (phase A of school / parent logins).** Schools sign in at /portal (web and app) with a login
  created on their client page → School portal (choose sections, reset, switch off): their orders step by step,
  invoices, receipts, amount due, documents, marketing material and design tools, support requests answered from the
  CRM. School logins never reach the CRM. (R64)

- `a59aa20` **Automatic WhatsApp payment reminders.** The CRM sends each school's payment reminder by itself (3 days
  before due, on the due date, then weekly) from the company's WhatsApp Business number; Settings → WhatsApp reminders
  (status, test, log with PDF / Excel); pause per school; off until the WhatsApp API is connected. Also: the code
  check (lint) no longer reads the PDF reader's library file. (R63)

## 26 Nov 2026

- `73a8ce9` **View PDF on phones, sturdier.** The website redirects a phone opening a CRM PDF / file to the viewer
  (works with old screens still loaded); the CRM reloads itself once when a newer version is live, so the app doesn't
  keep running old screens after an update. (R62)

- `fa2d6c0` **Preview shows the PDF on phones and in the app** (instead of downloading it): the CRM's own viewer with
  zoom, Download and Back, for every Preview / View link to a PDF or uploaded file. (R62)

- `6d153db` **Backup and disaster recovery.** Settings → Backup → Download full backup (every table and file, one
  file); restore into a new database with `scripts/restore-backup.ts`; guide `docs/DISASTER_RECOVERY.md` for losing
  Vercel, Neon or GitHub. Rehearsed: restored copy identical. (R61)

- `8452709` **Book covers without a logo** show only the school name in the front box (no initials badge). (R58)

- `e93f0a2` **Old records: salespeople without a login.** A name in the file with no CRM user (left, or now under
  another name / role) is added as **Former staff** (no login); their schools are seen by Admin / Director only until
  handed over. Upload summary says who was added; Users page shows "Former staff". (R60)

- `503d500` **Old records upload.** Leads → Upload leads also takes an "Old records" sheet (the team's earlier daily
  sales report): each school becomes a Contacted lead dated on its visit, with no follow-up or to-do, the visit and
  remark in its history; contact / mobile may be blank ("Not recorded"); repeat visits merge. The DSR was converted
  into this file (214 schools). (R60)

## 25 Nov 2026

- `42e50a6` **Offline book cover file** `book-cover-designer.html` (about 4 MB): the UKG book cover designer in one file
  that opens without login or internet, like the ID card file; link on Marketing → Tools. (R59)

- `b02a78f` **Book cover designer** (Marketing → Tools → What to design: UKG book covers): the 9 UKG covers with
  the school's logo and name on the front and its logo, name, address and phone on the back, in place of Wonder
  Learning's; download JPG / PDF at cover size / all 9, or share on WhatsApp. (R58)

- `5cf44a9` **ID card designer** (Marketing → Tools): the sales person picks or types the school's details and logo,
  presses Generate and sees 8 ID card designs with them in a pop-up; download PNG / print-size PDF / all designs, or
  share on WhatsApp. Also as a separate file `id-card-designer.html` that opens without login. (R57)

- `4ce53a0` **Order tracker** (Operations → Order tracker): every order from the received PO through sales order,
  production, dispatch, invoice and payment on one page, with the next step and days late; stage filters, search,
  PDF / Excel. (R56)

- `78cc20a` **Mark ready with a confirmation list.** "Everything is ready" in one click, or edit the kits finished and
  the items used and save all stock at once; kits can be finished in batches; "Undo finished". (R55)

- `1109a23` **Inventory & production.** Stock of every kit, kit item and book; production orders made by themselves
  from sales orders (received POs) for a new Production login (Start → Ready: kits in, items out); dispatch takes
  stock out; returned material comes back as good or damaged stock; adjustments, opening stock, reorder levels,
  movements; PDF / Excel; dashboard counts. (R54)

## 24 Nov 2026

- `3af7957` **Marketing material library.** New menu page: presentations, brochures, videos, animations, HTML files and
  PDFs by category; small files uploaded, big ones as Google Drive links; open, download, WhatsApp or copy a link the
  school can open without logging in. Switch in Settings → Features. (R53)

- `aa49275` **Mandatory client documents.** Settings → Documents lists the documents every client must give; each
  client shows "x of y received" with ticks and Upload buttons; Clients list tag + "Documents pending" filter;
  dashboard count. Starting list until the client sends theirs. (R53)

- `c588dc0` **Short, damaged and returned material.** On a sales order, **Report problem** (or **Problem?** on a
  challan), then **Send replacement** (its own replacement challan), **Refund / adjust** (credit note or money paid
  back; Admin / Sales Head) or **Close**. Open problems show on the dashboard. Also a fix to the pie chart code. (R53)

- `9525501` **All states, union territories and districts.** Settings → Locations now has all 28 states and 8 union
  territories with their 782 districts; pick a state and its districts appear (lead form, filters, Excel template).
  Existing cities kept. (R53)

- `85d330b` **Outstanding by school pie** on the Finance dashboard: overall outstanding, each school's share in %;
  also in the dashboard PDF / Excel. Client meeting points recorded as R53. (R53)

## 6 Nov 2026

- `529c3f9` **Wonder Learning look on every screen** (design only): puzzle-coloured menu icons, colour band on page titles,
  pop-ups and tabs, a purple welcome banner with the W O N D E R children on the dashboard, faint puzzle pieces in the
  background, coloured dots on card titles, lavender table headings, puzzle piece on empty lists. (R52)

- `57814a7` **Sign-in artwork: children holding the letters.** Six children each hold up a puzzle piece with one letter,
  spelling W O N D E R in the logo's colours. (R52)

- `6f82067` Sign-in page keeps the WONDER puzzle pieces; the option for the Canva illustration is removed (owner's decision). (R52)

- `659b19a` Sign-in illustration may be a JPG as well as a PNG (`public/brand/login-art.jpg`). (R52)

- `45d1fba` **New look in the Wonder Learning brand.** Purple from the logo with its six puzzle-piece colours (a colour
  band on the side menu and on phones), rounded friendly headings (Quicksand, picked with Adobe's type palettes),
  rounder cards and buttons, new sign-in page with a purple welcome panel and the WONDER puzzle pieces (or the Canva
  illustration once it is added). Report PDFs and the default kit colour use the brand purple. (R52)

## 3 Nov 2026

- `0de4854` **School logo on the PO template.** In "Send PO template", upload the logo the school sent (PNG or JPG); it
  prints at the top of their PO template and is kept for the school's later POs. (R51)

- `b63191e` **Convert to PO.** A sent quotation has a "Convert to PO" button: send the PO template, or upload the PO
  received from the school (PO number, date, file). The quotation then shows "PO received". New sales order lists only
  quotations converted to a PO (no blank orders); the PO number, date and file go onto the order. (R50)

- `aeecea4` **Quotation page 2 shows only the selected kits.** Instead of the fixed list from Settings, page 2 now
  lists each quoted kit with its own items (items taken out for the school left off, added ones listed), two kits
  per page, then the other quoted lines. (R49)

## 30 Oct 2026

- `2a593f6` **WhatsApp with PDF for every document, PO checklist ticks, cities, new lead source.** Proforma invoice,
  delivery challan and credit note now have a WhatsApp button that sends the PDF with a private link (like quotations,
  invoices and receipts). Send PO template: tick the kits and items to print from page 2 (kits with a quantity by
  default); unticked items go under Material Exclude; the checklist pages show ✓. Settings → Locations: delete a city.
  Lead Excel upload adds a new city to Locations by itself. Lead source "Direct School Visit". (R48)

## 26 Oct 2026

- `900c425` **New price list.** The client's "Kit Cost" Excel replaces all products: Play Group, Nursery, LKG and UKG kits
  with item prices and MRPs in four modules, plus 10 other books / notebooks (no prices yet). Old kits, Nursery Core /
  Focus / Plus and the 33 optional items removed; kept for reference in docs/OLD_PRICE_LIST.md. (R47)
- `49737e0` **Lead source optional, to-do colours, editable quotations.** Lead source no longer required (form + Excel
  template). To-do calendar: done green ✓, pending blue, overdue red, counts and an overdue strip; list colours too.
  Sent quotations can be edited (same number) until a sales order is made from them. (R46)

## 14 Oct 2026

- `ff10bec` **Today's to-dos after login, 15-minute reminders, read / unread.** After choosing the year you first see your
  overdue and today's to-dos (Skip goes to the dashboard). The bell reminds you 15 minutes before a timed to-do (pop-up,
  checked every minute; optional browser notifications) and has Mark read / Mark unread / Mark all read. Removed the
  temporary Clear test data page. (R45)
- `5e51e91` **Leads: salesperson filter** for Admin, Director and Sales Head; the export follows it. (R44)
- `84e49c4` **Salesperson filter, opportunity sort, direct conversion, remove client, WhatsApp with PDF, transfers.**
  Temporary Settings → Clear test data (updated for expenses, company accounts and transfers). Dashboard "Salesperson"
  filter covers the whole page and export. Opportunities sort newest / oldest / closing soonest, with date and time.
  "Convert to client" from any open stage (marks Won). Admin "Remove client" for mistaken conversions. WhatsApp sends
  the PDF too (phone share screen; Android app 1.3; computer saves the PDF to attach). Lead / client transfers with
  Sales Head / Admin approval: Transfer button, Transfers page, bell, export, feature switch. (R43)

## 10 Oct 2026

- Docs only: plan for moving to the client's domain recorded as R42 (starts after the client's testing); no app change.

## 5 Oct 2026

- `5375275` **Mobile 10 digits, competitor Other, one WhatsApp tab, client ledger.** Mobile boxes take 10 digits only
  (+91 / 0 removed; existing numbers tidied; Excel upload checks it). Competitor "Other" asks which one. WhatsApp on a
  computer opens WhatsApp Web in one tab and reuses it. Client page has a **Ledger** tab with PO numbers (also in the
  Ledger menu, its export and the timeline). Renewal-with-dues rule written down. (R41)
- Docs only: AI ideas (chatbot, bill reading…) recorded as R40, on hold by the owner's choice; no app change.
- `36b5a48` **Company accounts.** Money accounts (bank, cash, card) with opening balances; every rupee tagged to an
  account (school payments "Received into" on approval, company expenses, pay-backs, advances); transfers; other
  money in / out; supplier **bills to pay** with GST %, Director approval and part payments; **salaries** register;
  **account books** with running balance, Matched tick and move-to-account; **Company finance** overview (money in /
  out, by month, balances, still to come in / to pay, income vs expense, GST summary). PDF / Excel for each, bell
  alerts, menu badges, dashboard tiles, feature switch. Minus amounts now show as −₹4,000. (R39)

## 4 Oct 2026

- `fcccd24` Docs only: plan for **company accounts** (R39) recorded for the next session; no app change.
- `6c572e5` **Expenses: no-bill option, company card, Director approval.** "Is the bill available?" Yes → upload,
  No → description. New "Company credit card" in Who paid. Expenses approved by the Director (Admin until a
  Director login exists). (R38)
- `7cbba77` **Expenses & advances.** My expenses for everyone (bill photo from the phone, own money / advance);
  Accounts → Expenses: approve / reject, pay back, give advances, company expenses, balances per person, PDF/Excel,
  dashboard tile, bell, feature switch. Menu highlights the most specific item. (R37)
- `07bc6be` **Accounts: payment approval.** Payments recorded by the team wait in Accounts → Payment approvals
  (Director / Admin for now). Approved: counted, receipt number, receipt can be sent, "Send receipt" to-do.
  Rejected: reason to the recorder. Menu badge, bell alert, dashboard tile, PDF/Excel, feature switch. (R36)
- `abe44e0` **Correct school details anywhere.** Edit school details on converted / disqualified leads and in the
  opportunity window; client Edit details too. One correction updates the lead, opportunity, client and draft
  quotations. (R35)
- `316ce95` **Hot or Warm at conversion.** Converting a lead (button, Log interaction tick, Qualified status, Excel
  upload) offers only Hot and Warm; Cold stays available later on the opportunity. Lead template updated. (R34)
- `9fdb37b` **PO exclusions + checklist, owner/salesperson walk-through, workflow guide.** The PO's Material Exclude
  lists items taken out of kits and the kit checklist is attached from page 2. Fixes from the walk-through: quoted
  leads convert at Proposal Sent; deal value from the PO template; client header layout; wording. New
  `docs/WORKFLOW.md` and a switchable **How it works** page. (R33)

## 3 Oct 2026

- `5ed4c06` **Renewals by financial year.** Renewal opportunities are for the next FY (April – March), valued at
  this FY's orders; "AY" → "FY" on screens. (R32)
- `e4ae6e7` **Financial year.** After login, choose the year (2026-27 …) or All years; it shows in the top bar and
  can be changed any time. Lists, dashboard, ledger and exports follow it; open items carry over. Clients stay
  listed every year with their standing (Renewed / New / Not renewed …) and filter chips. Phone top bar fix. (R31)
- `878a273` **To-do opens on the calendar.** Double-click a day (or an hour in the week) to add a to-do on it;
  phones get a + Add button per day. List view stays available. (R30)
- `8261a5f` **Transport and kit changes on quotations.** Hidden transport per kit on any quotation line (inside
  the price, never printed). Change kit items: take items out or add optional items, with MRP/price following
  the item prices; the checklist follows. Prices only from the Excel: class-kit prices from the sample PO cleared;
  fixed freight ₹100 removed from Focus (₹2,854) and Plus (₹3,144). Kit items carry their prices. (R29)
- `c6f240b` **Price list and filters.** Nursery Core/Focus/Plus kits and 33 optional items loaded with school
  price and MRP; products have an MRP that fills quotations; conflicts list in `docs/PRICING.md`. Create
  quotation on a lead (moves to the opportunity on conversion). Facebook/Instagram merged into Social Media.
  Pipeline fits one screen. Filters default to All. To-do calendar (month/week). From–to date filter on
  leads, opportunities, clients, outstanding and To-do, also in the exports. (R28)
- `d1d1d3b` **Client's own templates and kit-wise products.** Products are now the four class kits
  (with contents from the client's checklist) plus seven optional add-ons; the seven sample services are
  removed (one-time migration). New kit checklist PDF. Receipt and PO template rebuilt in the client's
  formats; receipt numbers 1/26-27 and PO numbers PO/2627/1 with starting-number settings; Upload signed PO
  pre-fills PO number, kits and delivery date. Settings → Quotation renamed **Documents** (quotation text +
  PO/receipt settings). **Settings → Project documents** shows the docs inside the CRM. (R26, R27)

## 2 Oct 2026

- `a323882` **Project documents.** Added `docs/`: requirements log, business rules, downloads &
  templates checklist, status, this change log. `CLAUDE.md` now says to keep them updated. (R25)
- `59a80eb` **Downloads match the current app.** Lead Excel template: "Opportunity Category (if Qualified)"
  is required only for Qualified rows, and the upload now enforces that like the form; clearer column notes;
  corrected example row; Read me explains "Assigned To". Upload screen asks for a fresh template.
  Dashboard PDF/Excel follows the chosen Show sections. (R25)

## 1 Oct 2026

- `aae531d` Removed the **Clear test data** page. Dashboard **Show** buttons: Sales, Finance, Team &
  management, Service & delivery; pick one or several; remembered on the device. (R23, R24)
- `da347fd` Temporary **Clear test data** page (Admin/Director) to empty testing data before client
  testing; used once, then removed in `aae531d`. (R23)
- `0087b93` **Prototype look:** top bar with search, "+ Add" and alerts bell; dashboard lifecycle strip and
  period buttons; client page header card with % collected ring, summary strip and tabs; lighter row buttons. (R22)
- `bfc2356` **Phone taps:** pop-ups as bottom sheets sized to the screen, no keyboard on open, whole page
  scrolls on phones, 16px fields (no iPhone zoom), calendar icon opens the phone's picker, pipeline scrolls,
  "Change a field to save" hint. (R21)
- `62c4fb0` Leads: **Added** date/time column and sort; **"Assigned to"** instead of "Owner" for the
  salesperson everywhere; contact card on the lead page; bigger back links. (R20)
- `ba2cfec` Docs: feature switches, money rules, new modules.
- `cb74a7b` Renewals, outstanding ageing & forecast, targets, quotation validity / expired. (R19 B5–B7, B10)
- `c971a57` Dispatch & delivery challan; client documents; extra contacts per school. (R19 B4, B8, B9)
- `5975f80` Advance payments and proforma invoice; cheque/PDC tracking; credit notes. (R19 B1–B3)
- `dfaeec3` Hand over work; phone fixes (pipeline width, duplicate title, lead header). (R19 A5, A7)
- `2071774` Duplicate lead warning; login lock after 5 tries; forgot password. (R19 A3, A4)
- `94b1f6a` Edit client details; money corrections only for Admin/Sales Head/Director; **Settings → Features**
  switches. (R19 A1, A2)
- `1f68239` Wonder Learning logo. (R18)
- `c511371` PO template made a visible two-step box on the client page. (R17)
- `dd1cbe5` Test clean-up.
- `5c19732` **Ledger** and PDF/Excel export on every report. (R16.5, R16.6)
- `e8cadb9` **To-do** for every user (own items, Done/Postpone/Cancel); payment promise date. (R16.3, R16.4)
- `489f219` Category moved to opportunities; **purchase orders** (PO number on SO and invoice); quotation
  time on sales orders. (R16.1, R16.2, R16.10)
- `2a01e49` Add/delete products; Convert to opportunity buttons; payment receipts. (R15)
- `ae04920` **Android app** (online only) and Download app page. (R14)
- `932a1f6` **Sales orders, invoices, instalment payments, outstanding, reminders.** (R12)
- `7487cf0` Expected deal value drives pipeline totals.
- `32bccfc` Opportunity panel: removed "Items of interest"; ₹ on quotation amounts. (R11)
- `c2d07ce` **Quotations**: create, edit, send, revise in the client's 3-page format. (R11)
- `5f63a17` **Bulk lead upload via Excel.** (R9)
- `c6557e3` Admin-managed states and cities, strict State/City everywhere. (R10)
- `b2ac09d` Lead form changes from the client's document; Opportunities list; convert won deals to clients. (R8)
- `6934e65` Recorded the web + mobile rule and the Phase 1 mobile backlog. (R7)

## 30 Sep 2026

- `918d80a` Fixed forms jumping to the top on every keystroke. (R6)
- `beaea58` Sales Head manages products and prices. (R4)
- `ecbec40` Sales Managers see only their own data; Sales Head, Admin, Director see all. (R3)
- `c38db8f`, `fc02f8d` One-click Vercel + Neon deployment and plain-language guide (`DEPLOY.md`). (R5)
- `b5211b2` **Phase 1 app:** login, access control, leads, pipeline, follow-ups, dashboard. (R1)
- `ec2f3a1` Admin and Sales Head roles; seed the real team. (R2)
- `1a28767` **Phase 1 database design** (approved before building). (R1)
