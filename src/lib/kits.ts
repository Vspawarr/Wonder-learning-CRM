// Wonder Learning's product catalogue (R69, 14 Dec 2026), from the client's checklist
// "Wonder_Learning_One_Box_Checklist_2027-28.xlsx" (One Box Solution, Academic Year 2027-28): one kit per class
// (Play Group, Nursery, LKG / Jr. KG, UKG / Sr. KG) with its groups as on the sheet, the optional add-ons of LKG and
// UKG (marked Optional inside the kit, R68), and the six support services, the same for every class.
// The sheet has no prices: MRP, rock-bottom and selling prices are filled in Settings → Products (Director / Admin).
// The migration 20261214120000_one_box_catalogue loaded the same list into the live database and removed the old
// products. Earlier catalogues are kept for reference in kits-2026.ts (Kit Cost, Oct 2026) and kits-old.ts.
import type { KitSection } from "./quotation-text";

/** "## Academic Kit | 6 Text Books": the part after " | " prints under the heading. */
export const splitKitTitle = (title: string) => {
  const [head, ...rest] = title.split(" | ");
  return { head: head.trim(), sub: rest.join(" | ").trim() };
};

export type CatalogueProduct = {
  code: string;
  name: string;
  category: string;
  price: number | null;
  mrp?: number | null;
  gstRate: number;
  /** Heading colour on the kit checklist. */
  color: string | null;
  contents: KitSection[] | null;
};

/** Category of products sold on their own as add-ons (none in the One Box list; Admin can add some). */
export const ADD_ON_CATEGORY = "Optional add-on";

/**
 * R68: support services, the same for every class, ticked per school on a quotation. They have an MRP
 * (filled in Settings → Products) but their selling price is always nil (free).
 */
export const SUPPORT_SERVICE_CATEGORY = "Support service";
export const isSupportService = (p: { category: string | null }) => p.category === SUPPORT_SERVICE_CATEGORY;

/** R68: a class kit (items in groups), an add-on item, or a support service (MRP only, selling price nil). */
export type Kind = "kit" | "item" | "service";
export const kindOf = (p: { contents: unknown[] | null; category: string | null }): Kind =>
  p.contents?.length ? "kit" : isSupportService(p) ? "service" : "item";

const COMMON_KIT = [
  "School Bag",
  "Student's Diary",
  "Child ID Card with Holder & Sling",
  "Parent Escort Card",
  "Birthday Crown",
  "Sports Day Invitation Card",
  "Annual Day Invitation Card",
  "Grandparents Day Invitation Card",
  "PTM Invitation Cards (1 to 4)",
  "Report Card / Achievement Card",
];
const COMMON_END = ["Sports Day Medal", "Sports Day Certificate", "Graduation Certificate"];
const CLASS_CONNECT = ["Portfolio File", "Portfolio Book", "Art & Craft Kit"];
const HOME_CONNECT = ["Theme Kit – Books 1 to 9", "My Reusable Chalkbook"];

/** One group of a kit; optional add-ons are marked so a quotation leaves them out unless ticked. */
const group = (title: string, items: string[], optional = false): KitSection =>
  optional ? { title, items, optional: items.map(() => true) } : { title, items };

/** The four class kits, groups in the sheet's order. */
export const ONE_BOX_KITS: { code: string; name: string; color: string; contents: KitSection[] }[] = [
  {
    code: "K01",
    name: "Play Group Kit",
    color: "#F08A1C",
    contents: [
      group("Academic Kit | 6 Text Books", ["My Wonder Book 01 to 06"]),
      group("Class Connect Kit | 5 items", ["Portfolio File", "Portfolio Book", "Art & Craft Kit (20 Activities)", "Plastic Scissor", "Apron"]),
      group("Exploration Box | 6 items", [
        "Flash Cards – Sensory",
        "Lacing Board, Zipping & Velcro",
        "Feeling Cards",
        "Sandpaper Letters & Numbers",
        "Interlinking Foam Sheets",
        "Milestone Album",
      ]),
      group("Common Kit | 13 items", [...COMMON_KIT, ...COMMON_END]),
    ],
  },
  {
    code: "K02",
    name: "Nursery Kit",
    color: "#EE2A50",
    contents: [
      group("Academic Kit | 4 items", [
        "Text Book Set (01 to 09)",
        "My Practice Notebook – Maths",
        "My Practice Notebook – English",
        "Assessments – Hard Copy (Eng, Maths & EVS)",
      ]),
      group("Class Connect Kit | 3 items", CLASS_CONNECT),
      group("Home Connect Kit | 2 items", HOME_CONNECT),
      group("Common Kit | 14 items", [...COMMON_KIT, "My Book of Memories", ...COMMON_END]),
    ],
  },
  {
    code: "K03",
    name: "LKG Kit",
    color: "#3CAE1A",
    contents: [
      group("Academic Kit | 8 items", [
        "Text Book Set (01 to 09)",
        "My English Writing Book – 1",
        "My English Writing Book – 2",
        "My Number Writing Book – 1",
        "My Number Writing Book – 2",
        "My 5 Line Notebook – Swar",
        "My 5 Line Notebook – Vyanjan",
        "Assessments – Hard Copy (Eng, Maths & EVS)",
      ]),
      group("Class Connect Kit | 3 items", CLASS_CONNECT),
      group("Home Connect Kit | 2 items", HOME_CONNECT),
      group("Common Kit | 14 items", [...COMMON_KIT, "My Book of Memories", ...COMMON_END]),
      group("Optional Add-ons", ["Hindi Akshar Gyan – Swar Text Book", "Hindi Akshar Gyan – Vyanjan Text Book"], true),
    ],
  },
  {
    code: "K04",
    name: "UKG Kit",
    color: "#1C75BC",
    contents: [
      group("Academic Kit | 6 items", [
        "Text Book Set (01 to 09)",
        "My Phonics Notebook – 1",
        "My Phonics Notebook – 2",
        "My Number Writing Book – 1",
        "My Number Writing Book – 2",
        "Assessments – Hard Copy (Eng, Maths & EVS)",
      ]),
      group("Class Connect Kit | 3 items", CLASS_CONNECT),
      group("Home Connect Kit | 2 items", HOME_CONNECT),
      group("Common Kit | 14 items", [...COMMON_KIT, "My Book of Memories", ...COMMON_END]),
      group(
        "Optional Add-ons",
        [
          "Hindi Text Book – Shabad Gyan",
          "Hindi Text Book – Matra Gyan",
          "My Cursive Textbook",
          "My Phonics Reader Book",
          "My Notation Writing Notebook",
          "My 5 Line Notebook",
        ],
        true,
      ),
    ],
  },
];

/** The sheet's "SUPPORT SERVICES" line, the same for every class. */
export const SUPPORT_SERVICES = [
  "Teacher Training",
  "Event Guidelines",
  "Day-to-Day Academic Support",
  "Observation Visits (when needed)",
  "Daily Teaching Plans",
  "Curriculum & Syllabus Support",
];

/** Everything a brand-new database starts with (the live one got the same through the migration). */
export const CATALOGUE: CatalogueProduct[] = [
  ...ONE_BOX_KITS.map((k) => ({ code: k.code, name: k.name, category: "Student kit", price: null, mrp: null, gstRate: 0, color: k.color, contents: k.contents })),
  ...SUPPORT_SERVICES.map((name, i) => ({
    code: `S${String(i + 1).padStart(2, "0")}`,
    name,
    category: SUPPORT_SERVICE_CATEGORY,
    price: 0,
    mrp: null,
    gstRate: 0,
    color: null,
    contents: null,
  })),
];
