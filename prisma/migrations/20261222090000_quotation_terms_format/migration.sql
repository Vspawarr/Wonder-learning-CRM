-- R72: the terms of the owner's Quotation_Format.docx (page 1 terms, terms & conditions, payment schedule 50/25/25,
-- notes) replace the saved quotation text in Settings → Quotation, if one was saved. Other saved parts are kept.
UPDATE "AppSetting"
SET "value" = jsonb_set(jsonb_set(jsonb_set(jsonb_set("value",
    '{quoteTerms}', '["The quotation is valid for two weeks subsequent to the date provided above.","To accept this quotation, sign and send document on the mail address mentioned above."]'::jsonb),
    '{terms}', '["!School will get school Bags, Text Books, Work Books, Note Books, Student Diary, Annual Report Card & other merchandised material customised with their logo & name on the cumulative order of 150 or above 150 student kits.","School with order less than 150 student kits can avail the customized stuff by paying **Rs.250/- per student kit extra**.","Any Shipment takes min. 45 days to deliver goods.","Min. 50 kits order is required."]'::jsonb),
    '{payment}', '["An advance payment of 50% of PO value via CDC (Current Dated Chq.) should be made along with PO.","A PDC for 25% payment of PO value should be presented against Proforma Invoice & handed over to the representative of Wonder Learning at the time of delivery.","A PDC for 25% payment of PO value should be given along with PO to be cleared within 45 days after delivery of the material."]'::jsonb),
    '{notes}', '["School will make the payment through NEFT/Cheques only.","Payment should be made by cheques “payable at par in India” of Nationalized/private Banks only.","Co-operative banking cheques will not be acceptable.","Payment should be made to “Wonder Learning India Pvt. Ltd” only.","Kit cost is all inclusive… No extra GST.","School will provide 1 CDC & 2 PDCs (Post Dated Cheque) along with the Purchase Order (P.O.)."]'::jsonb),
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'quotation.content';
