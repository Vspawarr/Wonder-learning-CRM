-- R69: the owner's "One Box Solution 2027-28" checklist replaces every earlier product (owner: "remove all old
-- products and add this product"). No prices in the sheet: MRP / rock bottom / selling price are filled in
-- Settings → Products. Quotations, orders and invoices already made keep their own descriptions and prices.

-- 1. Remember the old products and free their codes.
CREATE TEMP TABLE "_old_product" AS SELECT "id", "name" FROM "Product";
UPDATE "Product" SET "code" = 'OLD-' || "code";

-- 2. The new catalogue: four class kits (optional add-ons marked inside LKG / UKG) and six support services.
INSERT INTO "Product" ("id", "code", "name", "type", "category", "price", "mrp", "gstRate", "active", "sortOrder", "contents", "color", "updatedAt") VALUES
  ('ob_k01', 'K01', 'Play Group Kit', 'MATERIAL', 'Student kit', NULL, NULL, 0, true, 1, '[{"title":"Academic Kit | 6 Text Books","items":["My Wonder Book 01 to 06"]},{"title":"Class Connect Kit | 5 items","items":["Portfolio File","Portfolio Book","Art & Craft Kit (20 Activities)","Plastic Scissor","Apron"]},{"title":"Exploration Box | 6 items","items":["Flash Cards – Sensory","Lacing Board, Zipping & Velcro","Feeling Cards","Sandpaper Letters & Numbers","Interlinking Foam Sheets","Milestone Album"]},{"title":"Common Kit | 13 items","items":["School Bag","Student''s Diary","Child ID Card with Holder & Sling","Parent Escort Card","Birthday Crown","Sports Day Invitation Card","Annual Day Invitation Card","Grandparents Day Invitation Card","PTM Invitation Cards (1 to 4)","Report Card / Achievement Card","Sports Day Medal","Sports Day Certificate","Graduation Certificate"]}]'::jsonb, '#F08A1C', CURRENT_TIMESTAMP),
  ('ob_k02', 'K02', 'Nursery Kit', 'MATERIAL', 'Student kit', NULL, NULL, 0, true, 2, '[{"title":"Academic Kit | 4 items","items":["Text Book Set (01 to 09)","My Practice Notebook – Maths","My Practice Notebook – English","Assessments – Hard Copy (Eng, Maths & EVS)"]},{"title":"Class Connect Kit | 3 items","items":["Portfolio File","Portfolio Book","Art & Craft Kit"]},{"title":"Home Connect Kit | 2 items","items":["Theme Kit – Books 1 to 9","My Reusable Chalkbook"]},{"title":"Common Kit | 14 items","items":["School Bag","Student''s Diary","Child ID Card with Holder & Sling","Parent Escort Card","Birthday Crown","Sports Day Invitation Card","Annual Day Invitation Card","Grandparents Day Invitation Card","PTM Invitation Cards (1 to 4)","Report Card / Achievement Card","My Book of Memories","Sports Day Medal","Sports Day Certificate","Graduation Certificate"]}]'::jsonb, '#EE2A50', CURRENT_TIMESTAMP),
  ('ob_k03', 'K03', 'LKG Kit', 'MATERIAL', 'Student kit', NULL, NULL, 0, true, 3, '[{"title":"Academic Kit | 8 items","items":["Text Book Set (01 to 09)","My English Writing Book – 1","My English Writing Book – 2","My Number Writing Book – 1","My Number Writing Book – 2","My 5 Line Notebook – Swar","My 5 Line Notebook – Vyanjan","Assessments – Hard Copy (Eng, Maths & EVS)"]},{"title":"Class Connect Kit | 3 items","items":["Portfolio File","Portfolio Book","Art & Craft Kit"]},{"title":"Home Connect Kit | 2 items","items":["Theme Kit – Books 1 to 9","My Reusable Chalkbook"]},{"title":"Common Kit | 14 items","items":["School Bag","Student''s Diary","Child ID Card with Holder & Sling","Parent Escort Card","Birthday Crown","Sports Day Invitation Card","Annual Day Invitation Card","Grandparents Day Invitation Card","PTM Invitation Cards (1 to 4)","Report Card / Achievement Card","My Book of Memories","Sports Day Medal","Sports Day Certificate","Graduation Certificate"]},{"title":"Optional Add-ons","items":["Hindi Akshar Gyan – Swar Text Book","Hindi Akshar Gyan – Vyanjan Text Book"],"optional":[true,true]}]'::jsonb, '#3CAE1A', CURRENT_TIMESTAMP),
  ('ob_k04', 'K04', 'UKG Kit', 'MATERIAL', 'Student kit', NULL, NULL, 0, true, 4, '[{"title":"Academic Kit | 6 items","items":["Text Book Set (01 to 09)","My Phonics Notebook – 1","My Phonics Notebook – 2","My Number Writing Book – 1","My Number Writing Book – 2","Assessments – Hard Copy (Eng, Maths & EVS)"]},{"title":"Class Connect Kit | 3 items","items":["Portfolio File","Portfolio Book","Art & Craft Kit"]},{"title":"Home Connect Kit | 2 items","items":["Theme Kit – Books 1 to 9","My Reusable Chalkbook"]},{"title":"Common Kit | 14 items","items":["School Bag","Student''s Diary","Child ID Card with Holder & Sling","Parent Escort Card","Birthday Crown","Sports Day Invitation Card","Annual Day Invitation Card","Grandparents Day Invitation Card","PTM Invitation Cards (1 to 4)","Report Card / Achievement Card","My Book of Memories","Sports Day Medal","Sports Day Certificate","Graduation Certificate"]},{"title":"Optional Add-ons","items":["Hindi Text Book – Shabad Gyan","Hindi Text Book – Matra Gyan","My Cursive Textbook","My Phonics Reader Book","My Notation Writing Notebook","My 5 Line Notebook"],"optional":[true,true,true,true,true,true]}]'::jsonb, '#1C75BC', CURRENT_TIMESTAMP),
  ('ob_s01', 'S01', 'Teacher Training', 'SERVICE', 'Support service', 0, NULL, 0, true, 5, NULL, NULL, CURRENT_TIMESTAMP),
  ('ob_s02', 'S02', 'Event Guidelines', 'SERVICE', 'Support service', 0, NULL, 0, true, 6, NULL, NULL, CURRENT_TIMESTAMP),
  ('ob_s03', 'S03', 'Day-to-Day Academic Support', 'SERVICE', 'Support service', 0, NULL, 0, true, 7, NULL, NULL, CURRENT_TIMESTAMP),
  ('ob_s04', 'S04', 'Observation Visits (when needed)', 'SERVICE', 'Support service', 0, NULL, 0, true, 8, NULL, NULL, CURRENT_TIMESTAMP),
  ('ob_s05', 'S05', 'Daily Teaching Plans', 'SERVICE', 'Support service', 0, NULL, 0, true, 9, NULL, NULL, CURRENT_TIMESTAMP),
  ('ob_s06', 'S06', 'Curriculum & Syllabus Support', 'SERVICE', 'Support service', 0, NULL, 0, true, 10, NULL, NULL, CURRENT_TIMESTAMP);

-- 3. Leads and deals interested in an old class kit point to the new kit of the same class.
CREATE TEMP TABLE "_kit_map" AS
SELECT o."id" AS "old", CASE
    WHEN o."name" ILIKE '%play%group%' OR o."name" ILIKE 'PG %' THEN 'ob_k01'
    WHEN o."name" ILIKE '%nursery%' OR o."name" ILIKE 'NUR %' THEN 'ob_k02'
    WHEN o."name" ILIKE '%lkg%' OR o."name" ILIKE '%jr%kg%' THEN 'ob_k03'
    WHEN o."name" ILIKE '%ukg%' OR o."name" ILIKE '%sr%kg%' THEN 'ob_k04'
  END AS "new"
FROM "_old_product" o;
INSERT INTO "LeadInterest" ("leadId", "productId")
SELECT li."leadId", m."new" FROM "LeadInterest" li JOIN "_kit_map" m ON m."old" = li."productId" WHERE m."new" IS NOT NULL
ON CONFLICT DO NOTHING;
INSERT INTO "OpportunityItem" ("id", "opportunityId", "productId", "qty", "unitPrice")
SELECT 'obm_' || oi."id", oi."opportunityId", m."new", oi."qty", oi."unitPrice"
FROM "OpportunityItem" oi JOIN "_kit_map" m ON m."old" = oi."productId" WHERE m."new" IS NOT NULL
ON CONFLICT DO NOTHING;

-- 4. Remove the old products. Document lines keep their text and prices; only the link goes.
DELETE FROM "LeadInterest" WHERE "productId" IN (SELECT "id" FROM "_old_product");
DELETE FROM "OpportunityItem" WHERE "productId" IN (SELECT "id" FROM "_old_product");
UPDATE "QuotationItem" SET "productId" = NULL WHERE "productId" IN (SELECT "id" FROM "_old_product");
UPDATE "SalesOrderItem" SET "productId" = NULL WHERE "productId" IN (SELECT "id" FROM "_old_product");
UPDATE "InvoiceItem" SET "productId" = NULL WHERE "productId" IN (SELECT "id" FROM "_old_product");
UPDATE "StockItem" SET "productId" = NULL WHERE "productId" IN (SELECT "id" FROM "_old_product");
DELETE FROM "Product" WHERE "id" IN (SELECT "id" FROM "_old_product");

DROP TABLE "_kit_map";
DROP TABLE "_old_product";

-- 5. Stock items of the old catalogue that never had stock are hidden (the CRM brings back any the new kits need).
UPDATE "StockItem" s SET "active" = false
WHERE s."productId" IS NULL AND NOT EXISTS (SELECT 1 FROM "StockMove" m WHERE m."stockItemId" = s."id");
