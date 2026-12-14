# Wonder Learning CRM: notes for Claude

**Start here, every session:** read `docs/STATUS.md` (where things stand, what we're waiting for) and
`docs/REQUIREMENTS.md` (every client request R1…, with status). `docs/BUSINESS_RULES.md` explains how the CRM
behaves; `docs/DOWNLOADS_AND_TEMPLATES.md` lists every download/upload/template; `docs/WORKFLOW.md` is the client's
how-it-works guide (keep it in step with screens and buttons). **Disaster recovery** (R61): `docs/DISASTER_RECOVERY.md` (what lives where, settings to keep,
rebuild steps for losing Vercel / Neon / GitHub); full backup `src/server/backup.ts` (Settings → Backup, `scripts/backup.ts`,
restore `scripts/restore-backup.ts`); it covers every table by itself, keep `tests/r61.test.ts` passing. Update the guide
when hosting, settings or secrets change. README.md has setup,
roles and the code map. You should not need old chat history.

## Keeping the documents current (owner's standing request, R25)

- With **every push**, in the same commit: add an entry to `docs/CHANGELOG.md`; update the request's status
  in `docs/REQUIREMENTS.md` (add new requests at the bottom as R26, R27…, in the owner's words); update
  `docs/STATUS.md` if anything waited-on or pending changed; update `docs/BUSINESS_RULES.md` if a rule changed.
- **Downloads, uploads and templates must always match the current app.** When a field, label, list or rule
  changes, run the checklist at the bottom of `docs/DOWNLOADS_AND_TEMPLATES.md` (lead form, Excel template +
  upload rules + tests, report exports, PDFs, message texts) and fix them in the same commit.
- Never put passwords, database URLs or other secrets in code or docs (some were shared in chat; they live
  only in Vercel's environment variables).

## Working rules

- **Every screen must work well on both web and mobile.** From Phase 2 on, design and check each new
  screen at desktop width *and* phone width (about 390px) before calling it done: no sideways page
  scrolling, tap-friendly controls, and the key information visible without swiping tables.
  Prefer card lists over wide tables on phones.
- The owner is not a developer: explain changes and steps in plain language.
- Allowed-value lists have exactly one source: fixed lists in `src/lib/constants.ts`, states/cities in the
  database via `src/server/locations.ts`. The lead form, the Excel template and the upload parser must all read
  those; never hardcode a second copy.
- Visibility rules live only in `src/server/access.ts` / `src/lib/permissions.ts`.
- The Android app (`android/`) points at the live address in `Config.java`. If the domain changes, rebuild it (see `android/README.md`).
- Every report-like screen has PDF + Excel export (`ExportButtons` + a builder in `src/server/reports/index.ts`); add one for new reports.
- Opportunity "Category" (Hot/Warm/Cold, stored as `temperature`) belongs to the opportunity, not the lead.
- Products come only from the client's files. Current list: "One Box Solution 2027-28" checklist (14 Dec 2026, R69) in
  `src/lib/kits.ts` and `docs/PRICING.md`; prices (MRP / rock bottom / selling, R68) are entered by Director / Admin in
  Settings → Products. **Earlier catalogues are kept for reference**: "Kit Cost" (Oct 2026) in `src/lib/kits-2026.ts`,
  older ones in `docs/OLD_PRICE_LIST.md` / `src/lib/kits-old.ts`: if the owner asks for an old kit or price again, take it from there.
- Optional features are switchable in Settings → Features (`src/lib/features.ts`); new optional features should get a switch so the client can turn them off.
- Money corrections (cancel invoice, delete payment, credit notes, clear/bounce cheques) are for `canManageFinance` roles only.
- Inventory (R54, `src/server/inventory.ts`): stock is a sum of `StockMove`s; production orders come from sales orders;
  the `PRODUCTION` role only reaches /inventory (redirect in `src/auth.ts`). Stock changes for stock go through moves only.
- Deploys: pushing to the `claude/kind-pasteur-jpzqm5` branch auto-deploys to Vercel (see DEPLOY.md).

- No fictional sample data in seeds. No pull requests unless the owner asks. Only push to `claude/kind-pasteur-jpzqm5`.
- The look follows the client's prototype (top bar search/Add/bell, coloured strips, cards, tabs) in the Wonder
  Learning brand theme (R52): purple `--brand` #6C2D91, the logo's six puzzle colours (`--pz-*`, `.rainbow` band),
  Quicksand headings + Figtree body, rounded cards, puzzle-coloured menu tiles (`.nic`), dashboard `.hello` banner
  with `PuzzleArt`; design-only classes at the end of `globals.css`. Use the tokens in `globals.css`; keep new screens consistent with it. On phones, pop-ups are bottom sheets and the page itself scrolls.
- Dashboard sections (Sales, Finance, Team & management, Service & delivery) are listed in
  `src/lib/dashboard-sections.ts`; new dashboard content goes in one of them, and in the dashboard export too.
