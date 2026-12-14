# Current status

_Last updated: 25 Nov 2026. Update this page whenever the situation changes._

## Where things stand

- **Live:** wonder-learning-crm.vercel.app (free Vercel + Neon in Singapore). Every push to branch
  `claude/kind-pasteur-jpzqm5` goes live in 2–3 minutes. No pull requests are used.
- **Phase:** Phase 1 (Sales & Leads) plus most of the after-sale work (clients, quotations, PO, orders,
  invoices, payments, receipts, ledger, dispatch, renewals, targets) is built. Print press and services
  (training/audits) are not started.
- **Client testing:** test data was cleared on 1 Oct. Logins, products, states/cities, the quotation
  template and the feature switches were kept. Wonder Learning's team is testing with their own data and
  will send final inputs. **Next step: collect their feedback and add each item to `REQUIREMENTS.md`.**
- **Android app:** version 1.2 (versionCode 3), points at the Vercel address.

## Waiting on the client / owner

| Item | Why it matters | Ref |
|---|---|---|
| Feedback from the client's testing | Final changes before go-live | — |
| Check the district list (Settings → Locations) against the official Local Government Directory | It was typed from knowledge, not downloaded; a recently created or renamed district may be missing | R53 |
| **Inventory start:** create the production team's login (role Production) and enter **opening stock** for each kit and item | Until then stock shows below zero after production | R54 |
| Confirm which kit items are **different for each class** (now: the Class Connect books / notebooks) and which are shared | Stock is counted per class only for those | R54 |
| **List of mandatory client documents** | The checklist is built with a starting list; type the client's list in Settings → Documents | R53 |
| **Safety habits (R61):** download a backup weekly (Settings → Backup) into a private Drive folder; keep the Vercel settings (esp. `AUTH_SECRET`, `DATABASE_URL`) in a private note; two-step login on the GitHub account; monthly code ZIP. See docs/DISASTER_RECOVERY.md | Rebuild fast if Vercel / Neon / GitHub is lost | R61 |
| **Upload the old DSR file again** (Leads → Upload leads; schools already in are skipped): Pramod and Roshan are now added as Former staff, their schools visible to Admin only. Then decide who takes their schools (Settings → Users → Hand over work) | Old leads in the CRM | R60 |
| How to enter the **2 old orders** (Nityanand Preschool, Elite Kids Preschool) with their POs and payments | Old clients in the CRM | R60 |
| **Sample of the client's old data** (a few rows) | Import of old clients / segments (new, renewed, not renewed, left) | R53 |
| **Compressed PDFs of the Nursery and LKG book covers** (under ~10 MB each; the 62 MB Nursery file on Drive is too big to download) | Book cover designer for those classes (UKG is done) | R58 |
| Hiren Sir / owner: review the **8 ID card designs** (Marketing → Tools) and decide: Tools tab, separate HTML file, or both; samples for more design types (visiting card, certificate…) | Final approach for the designer | R57 |
| Which pages are slow, on which devices / browsers | Speeding up the site | R53 |
| **School / parent portal (R64):** phase A (school portal) is built. Next: phase B (students, parents, teachers). Decisions needed before parents use it: paid hosting (Vercel Pro ~$20/month + Neon paid), content file storage (Cloudflare R2 / Vercel Blob; videos on YouTube unlisted / Vimeo), privacy policy + parent consent (DPDP Act 2023); the LMS content files and report card format | Student / parent logins and LMS | R64 |
| **WhatsApp Business API** for automatic payment reminders: Meta Business account, WhatsApp number, approved "payment_reminder" template, token + `CRON_SECRET` in Vercel, then switch on (docs/WHATSAPP_SETUP.md; built 5 Dec, off until then) | Automatic WhatsApp payment reminders | R63 |
| **Staff: reinstall the Android app (version 1.3)** from the "Download app" page, so WhatsApp gets the PDF with the message | Older app versions send only the link | R43 |
| **Fill in rock-bottom prices and mark optional items** (Settings → Products, Director / Admin): each kit item's rock bottom, which items are Optional, and the **MRP of the 10 support services** | Until a rock bottom is set, quotations have no lower limit; until items are marked Optional, everything is compulsory | R68 |
| **Prices (and MRP) for the 10 "Other Note book" items** (O01–O10) from the new "Kit Cost" Excel, and the open points in `docs/PRICING.md` | Settings → Products; until priced they can't be added inside a kit | R47 |
| **Ask the owner, when we move to the main domain: the company's bank account names, the company card and the office cash, with their opening balances and the date** (owner: "I'll provide, ask me when we deploy on main domain"). Then add them in Accounts → Account books | Company accounts (built 5 Oct) need them for correct balances; until then entries show as "Not assigned" | R39 |
| **Create the Director's login** (Settings → Users → Add user, role Director). From then on **expense approvals go to the Director**, including Admin's own expenses, and so do supplier bills, salaries and other company payments (R39); until then Admin approves | Owner said: "expense approval should be to Director, keep in memory once we give credential to Director" | R38 |
| Who owns the **Accounts** section (payment approvals): today the Director / Admin logins; a separate Accounts login/role can be added | Decide the person and their access | R36 |
| Current receipt-book and PO numbers to continue from | Settings → Documents → Numbering | R27 |
| Whether receipts should carry a scanned signature image (now: name only) | Printing someone's signature automatically needs their OK | R27 |
| Invoice sample | Invoice PDF layout is provisional; add GSTIN, HSN/SAC, place of supply, bank details | R12, R19 C |
| Preferred number formats for quotation, sales order, invoice (receipt and PO now follow the client's books) | "Ranges in sync" | R16.8 |
| Custom quotation samples / other templates | Match their exact formats | R16.7 |
| Email account details (SMTP) | Turns on email for quotations, invoices, receipts, reminders and "Forgot password" | R19 A6, `DEPLOY.md` |
| Hosting plan decision (Vercel Pro, Neon with longer backups) | Free plans aren't meant for business use or real money data | R19 A8 |
| **Move to the client's domain (R42), starts after the client's testing is complete.** Agreed: GitHub stays with us; website (Vercel) and database (Neon) in the client's own accounts; current data copied after cleaning out our dummy data; Vercel connection set up as the client prefers (add us to their Vercel team, or a GitHub Action deploy). Owner will provide the domain. At the move also: bank accounts + opening balances, Director login, starting receipt / PO numbers, rebuild the Android app for the new address, redirect the old vercel.app address | Plan in REQUIREMENTS.md R42 | R13, R42 |
| Opening balances for the ledger, and their format | Not loaded yet | R16 |
| Point 5 of the lead feedback (it came through empty) | Unknown request | R20 |

## Known limits / not done

- The **How it works** menu page (workflow guide) is temporary: switch it off in Settings → Features when the
  team no longer needs it (R33).

- Invoice PDF layout is provisional (see above).
- Email is off on the live site until SMTP is set up; WhatsApp and Download work.
- Optional "manager approval for low prices" was not built (not requested).
- **AI features (R40)** are on hold by the owner's choice (they cost money per use); the ideas are listed in REQUIREMENTS.md R40.
- Later ideas not started: morning summary, automatic lead capture (website/Facebook/IndiaMART), WhatsApp
  Business API, "untouched 15+ days" list, change history, Accounts role.

## Working on the code (developers / Claude)

- Start with `CLAUDE.md`, then this folder. You should not need old chat history.
- Local: see `README.md` (Postgres via docker compose, `npm run dev`). Tests: `npm test` (integration tests
  against `TEST_DATABASE_URL`, 156 passing on 26 Oct), `npm run lint`, `npm run typecheck`.
- Database changes: add a migration in `prisma/migrations/` (Vercel runs `prisma migrate deploy` on each deploy).
- Before every push: tests, lint, typecheck, a build, a look at desktop and phone width, the downloads
  checklist in `DOWNLOADS_AND_TEMPLATES.md`, then update `CHANGELOG.md`, `REQUIREMENTS.md` and this page.
