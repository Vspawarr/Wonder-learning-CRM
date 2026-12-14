-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "floorPrice" DECIMAL(12,2);

-- AlterTable
ALTER TABLE "Quotation" ADD COLUMN     "services" JSONB;


-- R68: the support services from the quotation template's "Support & Services" list, as products
-- (category "Support service"): MRP to be filled in Settings → Products, selling price always nil.
-- Only added when no support service exists yet.
INSERT INTO "Product" ("id", "code", "name", "type", "category", "price", "mrp", "gstRate", "active", "sortOrder", "updatedAt")
SELECT v.id, v.code, v.name, 'SERVICE', 'Support service', 0, NULL, 0, true, v.ord, CURRENT_TIMESTAMP
FROM (VALUES
  ('svc_s01', 'S01', 'DTP (Daily Teaching Plan- Soft Copy)', 201),
  ('svc_s02', 'S02', 'Monthly & Weekly lesson plans- Printed Copy', 202),
  ('svc_s03', 'S03', 'Teachers Manual', 203),
  ('svc_s04', 'S04', 'Teachers Training- 1 (Cumulative)', 204),
  ('svc_s05', 'S05', 'Audit/Observation visits- 1', 205),
  ('svc_s06', 'S06', 'Continuous academic support over call/video', 206),
  ('svc_s07', 'S07', 'Digital Library', 207),
  ('svc_s08', 'S08', 'ERP System', 208),
  ('svc_s09', 'S09', 'Parent App.', 209),
  ('svc_s10', 'S10', 'Teachers App.', 210)
) AS v(id, code, name, ord)
WHERE NOT EXISTS (SELECT 1 FROM "Product" WHERE "category" = 'Support service')
  AND NOT EXISTS (SELECT 1 FROM "Product" p WHERE p."code" = v.code);
