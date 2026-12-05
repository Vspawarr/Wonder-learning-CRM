# WhatsApp payment reminders: one-time setup

_R63 (5 Dec 2026). The CRM sends payment reminders by itself on WhatsApp from the company's WhatsApp Business number,
through Meta's official **WhatsApp Cloud API** (no middleman company needed). Everything in the CRM is ready; it
starts sending once the steps below are done. Screen: **Settings → WhatsApp reminders**._

## What it does

- Every day at about 10:00 AM it checks every unpaid invoice. A reminder goes **3 days before the due date**, **on the
  due date**, then **every 7 days** while unpaid.
- **One message per school** with all its unpaid invoices: total due, invoice numbers, how late, a link to the invoice
  PDF and whom to contact (the school's salesperson and their mobile, or the office number).
- Sent to the school's **payments contact** (Client → Contacts, "gets payment reminders"), otherwise the school's mobile.
- Not counted as due: cheques waiting to clear, payments waiting for Accounts' approval. Paid invoices stop by themselves.
- A school can be **paused** (dispute, promise to pay): Client → Invoices & payments → "Automatic WhatsApp reminders:
  Pause".
- Each reminder is written in the school's activity and in **Settings → WhatsApp reminders → Reminders sent** (PDF /
  Excel). A failed one is tried again the next day, up to 3 times. The same reminder is never sent twice.

## Cost

Meta charges per message. Reminders are "Utility" messages; in India this is roughly **₹0.12 per message** (check
Meta's current price list: business.whatsapp.com → Pricing). 100 schools × 4 reminders a month ≈ ₹50 a month. Meta
needs a payment method in the WhatsApp Business account.

## Steps (owner / client, about 1 hour of work + Meta's approval time)

1. **Meta Business account:** business.facebook.com → create (or use) the company's account. Business verification
   (Business settings → Security centre) may be asked for: GST certificate or similar.
2. **WhatsApp number:** WhatsApp Manager (business.facebook.com/wa/manage) → Add phone number. Use a number that is
   **not** active in the ordinary WhatsApp / WhatsApp Business app (or delete that account first). Set the display
   name "Wonder Learning India". Verify by SMS / call.
3. **Payment method:** WhatsApp Manager → Settings → Payment methods → add a card.
4. **Message template:** WhatsApp Manager → Message templates → Create template:
   - Category **Utility**, name **payment_reminder**, language **English**.
   - Body: copy the text from Settings → WhatsApp reminders → "Message text for the template" (shown below too), and
     fill the sample values it lists. Submit; approval usually takes minutes to a day.
5. **Access token:** Business settings → Users → **System users** → Add (Admin) → Add assets → the WhatsApp account
   (Full control) → **Generate new token**, app = the WhatsApp app, permissions **whatsapp_business_messaging** and
   **whatsapp_business_management**, expiry **Never**. Copy the token (shown once; keep it in the private note).
6. **Phone number ID:** WhatsApp Manager → the number → (or developers.facebook.com → the app → WhatsApp → API setup)
   → copy **Phone number ID** (a long number, not the phone number).
7. **Vercel** → project → Settings → Environment Variables, add:

   | Name | Value |
   |---|---|
   | `WHATSAPP_TOKEN` | the token from step 5 |
   | `WHATSAPP_PHONE_NUMBER_ID` | the ID from step 6 |
   | `CRON_SECRET` | any long random text (e.g. from https://generate-secret.vercel.app/32); lets the daily run in |
   | `WHATSAPP_TEMPLATE` | only if the template got a different name than `payment_reminder` |
   | `WHATSAPP_TEMPLATE_LANG` | only if its language code isn't `en` (e.g. `en_US`) |

   Then **Deployments → ⋯ → Redeploy**. Keep these values in the private note (docs/DISASTER_RECOVERY.md §2).
8. **Test:** CRM → Settings → WhatsApp reminders → **Send a test message** to your own mobile.
9. **Switch on:** Settings → Features → **Automatic WhatsApp payment reminders**. The first run (next morning) sends
   each school with an unpaid invoice that is due or overdue its current reminder.

## The template text

```
Dear {{1}},

This is a gentle reminder from Wonder Learning India that {{2}} is pending against {{3}}. {{4}}

Kindly arrange the payment at the earliest. You can view the invoice here: {{5}}

Please ignore this message if the payment is already made. For any query, please contact {{6}}.

Thank you,
Wonder Learning India Pvt. Ltd.
```

{{1}} payments contact's name or school name · {{2}} total due · {{3}} invoice number(s) · {{4}} due / overdue
sentence · {{5}} invoice PDF link · {{6}} salesperson and mobile (or office number). The text is kept in
`src/server/finance/reminders.ts` (`TEMPLATE_TEXT`); if it changes there, submit the new text to Meta too.

## If something goes wrong

- Settings → WhatsApp reminders shows what is missing (connection, daily run, switch) and the last reminders with
  WhatsApp's error, e.g. "Template name does not exist" (name / language differs → `WHATSAPP_TEMPLATE(_LANG)`),
  "Authentication error" (token expired or wrong → new token), "Recipient phone number not in allowed list" (the number
  is still in Meta's test mode → finish steps 1–3).
- Vercel → project → Logs, filter "payment reminders": one line per daily run (sent / failed counts).

## For developers

`src/server/whatsapp.ts` (Cloud API call), `src/server/finance/reminders.ts` (schedule, message, run, log),
`src/app/api/cron/payment-reminders/route.ts` (daily, `vercel.json` crons, needs `CRON_SECRET`), table
`PaymentReminder` (one row per invoice and schedule date), `Client.autoReminders`. Tests: `tests/r63.test.ts`.
