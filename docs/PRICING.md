# Pricing

## Current products: "One Box Solution 2027-28" checklist (14 Dec 2026, R69)

The owner's `Wonder_Learning_One_Box_Checklist_2027-28.xlsx` **replaced every earlier product** (`src/lib/kits.ts`,
migration `20261214120000_one_box_catalogue`). The sheet has **no prices**: the Director / Admin fill in each item's
**MRP, rock-bottom and selling price** in Settings → Products (R68); a kit's prices are the totals of its compulsory items.

| Code | Kit | Groups (items) | Optional add-ons |
|---|---|---|---|
| K01 | Play Group Kit | Academic Kit (My Wonder Book 01–06) · Class Connect (5) · Exploration Box (6) · Common Kit (13) | — |
| K02 | Nursery Kit | Academic Kit (4) · Class Connect (3) · Home Connect (2) · Common Kit (14) | — |
| K03 | LKG Kit | Academic Kit (8) · Class Connect (3) · Home Connect (2) · Common Kit (14) | Hindi Akshar Gyan – Swar / Vyanjan Text Book |
| K04 | UKG Kit | Academic Kit (6) · Class Connect (3) · Home Connect (2) · Common Kit (14) | Hindi Shabad Gyan, Hindi Matra Gyan, My Cursive Textbook, My Phonics Reader Book, My Notation Writing Notebook, My 5 Line Notebook |

**Support services (S01–S06), same for every class:** Teacher Training · Event Guidelines · Day-to-Day Academic
Support · Observation Visits (when needed) · Daily Teaching Plans · Curriculum & Syllabus Support (MRP to fill; price Nil).

## Previous price list: "Kit Cost" Excel (26 Oct 2026, R47), reference only

Replaced on 14 Dec 2026 (R69); the data is kept in `src/lib/kits-2026.ts`. Loaded at the time exactly as given; it had
**replaced every earlier product and price** (older list in `docs/OLD_PRICE_LIST.md`).

| Code | Product | Price (SP) | MRP | Modules |
|---|---|---:|---:|---|
| K01 | Play Group Kit | ₹2,425 | ₹3,640 | Class Connect ₹900 · Home Connect ₹685 · Skill Booster ₹200 · Essential Kit ₹640 |
| K02 | Nursery Kit | ₹3,085 | ₹4,705 | Class Connect ₹1,790 · Home Connect ₹430 · Skill Booster ₹225 · Essential Kit ₹640 |
| K03 | LKG Kit | ₹3,370 | ₹5,065 | Class Connect ₹2,075 · Home Connect ₹430 · Skill Booster ₹225 · Essential Kit ₹640 |
| K04 | UKG Kit | ₹3,460 | ₹5,205 | Class Connect ₹2,165 · Home Connect ₹430 · Skill Booster ₹225 · Essential Kit ₹640 |
| O01–O10 | Other books & notebooks (sheet "Other Note book") | not given | not given | HINDI -Swar, -Vyanjan, -Shabda, -Matra; Reader book 1, 2; Note Book Capital Letter; Note Book Number 1 to 20; Five Line Note book; Square Note book |

Every item keeps its own price and MRP inside the kit (taking an item out of a kit on a quotation lowers the price by
it). Kit totals are the sums of the items and match the sheet's module totals. Transport stays separate (added per
quotation, hidden in the price, R29).

**To confirm with the client:**
1. **Prices (and MRP) for the 10 "Other Note book" items.** Until set in Settings → Products they can be added to a
   quotation as their own line with a typed price, but not added *inside* a kit.
2. The UKG column's Home Connect / Skill Booster / Essential Kit headings say "LKG"; loaded as UKG (same items as LKG).
3. Nursery / LKG / UKG Home Connect numbering skips 3 (1, 2, 4…): loaded as the six items shown.
4. The new kits no longer list the old checklist items (Common Kit greeting / invitation cards, text-book names…);
   the kit checklist PDF now prints the new modules. Is a separate detailed checklist still needed?

---

*Earlier notes (price files of 3 Oct 2026, now replaced; kept for history):*

From the client's two price files (received 3 Oct 2026), checked sheet by sheet against the kit checklist
(`WLI_Checklist_2025-26.pdf`), the sample PO (Caring Hood Preschool) and the quotation text. **The prices were
loaded into the CRM exactly as given** (Settings → Products); everything below needs the client's confirmation.
When a point is settled, change it in Settings → Products and mark it here. (R28)

## What the files contain

| File | Sheet | Contents |
|---|---|---|
| `Pric_list.xlsx` | **kit type** | Three **Nursery** kit types with school price (SP) and MRP per item: **Core** ₹2,112 / MRP ₹3,248 (5 items), **Focus** ₹2,954 / ₹4,430 (19 items), **Plus** ₹3,244 / ₹4,970 (24 items). All totals add up. |
| `Pric_list.xlsx` | **add itms** | 33 optional items: 10 books, 14 notebooks, 9 others (SP and MRP each). |
| `cost_for_nursery.xlsx` | **Nursery** | One Nursery kit, 18 items, no total written: adds up to **₹2,884 / MRP ₹4,320** (= Focus kit without the separate "Kit Box"). |
| `cost_for_nursery.xlsx` | **Sheet2** | Identical to "add itms" above. |

**Owner's rules (R29):** prices come **only from these Excel files**, not from the sample PDFs (those are formats).
**Transport** depends on the school's location: it is typed per quotation, hidden inside the price, so the fixed
"Freight Transport" ₹100 was taken out of the Focus and Plus kits (now **₹2,854** and **₹3,144**; MRP unchanged).
The class kits K01–K04 lost the prices that came from the sample PO and show "Not set".

**Loaded in the CRM:** products K05 Nursery Core Kit, K06 Nursery Focus Kit, K07 Nursery Plus Kit (with
their items as kit contents) and O01–O33 for the optional items, each with school price and MRP. Adding a
product to a quotation now fills in its MRP and price. The class kits from the PO (K01–K04) are unchanged.
My 7 unpriced placeholder add-ons (A01–A07) were replaced by the price list's items.

## A. Which kit and which price

1. ~~Nursery price doesn't match the PO (₹2,760).~~ Settled (R29): the PO is a format only; prices are the Excel's.
2. **Only Nursery is priced.** Are there Core / Focus / Plus kits (and prices, with item prices) for **Play Group,
   LKG/Jr. KG and UKG/Sr. KG**? Until then those kits have **no price** (the PO rates were removed).
3. **Two versions of the Nursery kit.** The Nursery cost sheet equals the Focus kit minus "Kit Box" (₹70 / ₹110),
   and groups items differently (Shape Kit under Home Connect, Portfolio under School Connect). Which is current?
4. **Class kit MRPs are unknown** for Play Group, Nursery, LKG and UKG kits (quotations show an MRP column).

## B. Kit contents: price list vs the checklist given to schools

5. The checklist's **Common Kit** (all classes) includes **School Bag, Student's Diary, My Book of Memories
   (memory album) and Sports Day Medal**. The Focus/Core kits don't include them; Plus has diary, album and medal
   but **no bag**; Bag is an optional item at ₹225.
6. Checklist: **3 greeting cards + 7 invitation cards** (Grand Parents Day, PTM 1–4, Sports Day, Annual Day);
   quotation page 2 says "10 invitation cards". Price list: only **"3 Greetings with Envelopes"**, no invitations.
7. Checklist: one **Parent - Escort Card**; price list: **"Escort Card 2"** (two cards?).
8. Checklist Nursery Academic Kit: **10 text books**; price list: **"Book 1 to 9"**.
9. Checklist Nursery "My Practice Notebook – **Maths / English**" vs price list "Practice Notebook – **Letters /
   Numbers** Nursery". Same items? They are inside the Plus kit and optional otherwise.
10. Checklist Nursery Resource Kit – Home has a **Crayon Box** and "Writing Marker / Sketch pen"; price list has
    Marker (₹7) but **no crayon box** (Jumbo Crayon box is optional, ₹55).
11. **Play Group** checklist includes Conical Crayon Box, Plastic Scissor, Apron and Play Dough in the kit; the
    price list has them only as **optional extras** (₹120 / ₹18 / ₹100 / ₹120).
12. **Group names differ:** checklist uses Common Kit / Academic Kit / Resource Kit (School, Home); price list uses
    Class Connect / Home Connect / Skill Booster / Essential Kit, and puts Portfolio under Home Connect (checklist:
    School). Which names should documents use?
13. Price-list items **not on the checklist**: Shape Kit, Assessments (on quotation page 2), Kit Box & Packaging,
    Freight Transport.

## C. Questions inside the price list

14. Focus and Plus kits charge **both "Kit Box & Packaging" ₹120 and "Kit Box" ₹70**. Two boxes, or a duplicate?
15. ~~Freight Transport ₹100 with MRP ₹0.~~ Settled (R29): taken out of the kits; transport is added per quotation.
16. **Odd notebook prices:** ₹39.60, ₹37.40, ₹35.20 (look like 10–20% off ₹44). Book 1 and Book 2 of the same
    notebook differ: English Writing LKG ₹48 / ₹44; My Number LKG ₹48 / ₹47; My Phonics UKG ₹39.60 / ₹40;
    My Number UKG ₹39.60 / ₹37.40. Intended?
17. "My Number Notebook - Book 1" has no class in the sheet (Book 2 says LKG); loaded as **LKG Book 1**.
18. **My Five Line Notebook** ₹25 school vs ₹90 MRP; the checklist has two kinds (LKG Swar/Vyanjan 5-line, UKG
    5-line 1 & 2) but the price list has one.
19. **Hindi:** the price list sells the books (Swar ₹140, Vyanjan ₹160, Matra ₹135, Shabda ₹140) and the Akshar
    Gyan notebooks (Swar, Vyanjan ₹55) separately; the quotation and checklist sell "Hindi Swar **TB & NB**"
    pairs. Sold as pairs (e.g. Swar ₹140 + ₹55)? No notebooks are priced for Matra and Shabda.
20. **New optional items** not in the checklist or quotation: Reading book 1 & 2, Swar Marathi, Vyanjan Marathi,
    Pattern Book. And checklist/quotation items with **no price**: "My Phonics Reader Book" (= Reading book?),
    "Cursive Textbook" (= Cursive Book ₹140?), Hindi Shabad Gyan / Matra Gyan notebooks.
21. Small fixes made while loading: "Curssive" → **Cursive Book**; Akshar Gyan items named "… Notebook" so they
    aren't confused with the Hindi books. Serial numbers in the sheets repeat (Plus kit 8–9 twice; "Other" starts
    at 13): please confirm no item is missing.
22. **GST** taken as **0%** on everything (quotation: "Kit cost is all inclusive, no extra GST").

## Price list as loaded (school price / MRP)

**Nursery Core Kit** ₹2,112 / ₹3,248: Book 1 to 9 (1,792 / 2,688), Portfolio Book (130 / 300), Portfolio File
(25 / 45), Report Card (65 / 90), Assessments (100 / 125).

**Nursery Focus Kit** ₹2,854 / ₹4,430 (sheet ₹2,954 less freight): Class Connect: Book 1 to 9 (1,792 / 2,688) · Home Connect: Flash Cards
(40 / 75), 10 Academic Posters (50 / 100), 3 Tracing Sheets (70 / 80), Marker (7 / 12), Portfolio Book (130 / 300),
Portfolio File (25 / 45) · Skill Booster: Shape Kit (20 / 35), 20 Art & Craft activities (220 / 430) · Essential:
I-card (60 / 70), Escort Card 2 (10 / 15), 3 Greetings with Envelopes (45 / 60), Sports Certificate (15 / 25),
Graduation Certificate (15 / 25), Report Card (65 / 90), Kit Box & Packaging (120 / 145), Assessments (100 / 125),
Kit Box (70 / 110). (Freight Transport 100 / 0 removed: transport is per quotation.)

**Nursery Plus Kit** ₹3,144 / ₹4,970 (sheet ₹3,244 less freight): Focus kit + Practice Notebooks Letters & Numbers (55 / 90 each), Diary
(60 / 120), Memory album (90 / 200), Sports Medal (30 / 40).

**Optional books:** Swar Hindi 140 / 180 · Vyanjan Hindi 160 / 195 · Matra Hindi 135 / 190 · Shabda Hindi 140 / 195 ·
Reading book 1 150 / 195 · Reading book 2 150 / 195 · Swar Marathi 150 / 195 · Vyanjan Marathi 160 / 195 ·
Pattern Book 160 / 195 · Cursive Book 140 / 195.

**Optional notebooks** (MRP 90 each): Practice Letters Nursery 55 · Practice Numbers Nursery 55 · English Writing
LKG 1 48 · English Writing LKG 2 44 · My Number LKG 1 48 · My Number LKG 2 47 · My Five Line 25 · Akshar Gyan Swar 55 ·
Akshar Gyan Vyanjan 55 · My Phonics UKG 1 39.60 · My Phonics UKG 2 40 · My Number UKG 1 39.60 · My Number UKG 2 37.40 ·
Notation Writing UKG 1 35.20.

**Optional other:** Bag 225 / 300 · Diary 60 / 120 · Memory album 90 / 200 · Sports Medal 30 / 40 · Jumbo Crayon box
55 / 65 · Plastic Scissor 18 / 25 · Play Dough 120 / 150 · Conical Crayons 120 / 150 · Apron 100 / 120.
