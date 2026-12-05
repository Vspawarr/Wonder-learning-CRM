// R63: sending WhatsApp messages from the company's WhatsApp Business number through Meta's WhatsApp Cloud API.
// Business-started messages must use a template Meta has approved (docs/WHATSAPP_SETUP.md has the exact text).
// Settings live only in Vercel's environment variables:
//   WHATSAPP_TOKEN            permanent access token (Meta Business → System users)
//   WHATSAPP_PHONE_NUMBER_ID  the sending number's ID (WhatsApp Manager → API setup)
//   WHATSAPP_TEMPLATE         approved template name (default "payment_reminder")
//   WHATSAPP_TEMPLATE_LANG    its language code (default "en")
import { normalizeMobile } from "@/lib/phone";

const GRAPH = "https://graph.facebook.com/v21.0";

export type WhatsAppConfig = { token: string; phoneNumberId: string; template: string; lang: string };

export function whatsappConfig(env: Record<string, string | undefined> = process.env): WhatsAppConfig | null {
  const token = env.WHATSAPP_TOKEN?.trim();
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) return null;
  return { token, phoneNumberId, template: env.WHATSAPP_TEMPLATE?.trim() || "payment_reminder", lang: env.WHATSAPP_TEMPLATE_LANG?.trim() || "en" };
}

/** WhatsApp's number format: country code + number, digits only ("919822012345"). Indian 10-digit numbers get 91. */
export function waTo(mobile: string | null | undefined) {
  const d = normalizeMobile(mobile);
  return /^[6-9]\d{9}$/.test(d) ? `91${d}` : null;
}

/** Template values can't hold new lines, tabs or more than 4 spaces in a row (Meta's rule), nor be empty. */
export const templateText = (s: string) => s.replace(/[\r\n\t]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, 1000) || "-";

export type SendResult = { ok: true; id: string } | { ok: false; error: string };

/** Sends the approved template with these body values ({{1}}, {{2}}… in order). */
export async function sendTemplate(cfg: WhatsAppConfig, to: string, values: string[], fetchImpl: typeof fetch = fetch): Promise<SendResult> {
  try {
    const res = await fetchImpl(`${GRAPH}/${encodeURIComponent(cfg.phoneNumberId)}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: cfg.template,
          language: { code: cfg.lang },
          components: [{ type: "body", parameters: values.map((v) => ({ type: "text", text: templateText(v) })) }],
        },
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const data = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string; code?: number } };
    if (res.ok && data.messages?.[0]?.id) return { ok: true, id: data.messages[0].id };
    return { ok: false, error: `${data.error?.message ?? `HTTP ${res.status}`}${data.error?.code ? ` (code ${data.error.code})` : ""}`.slice(0, 400) };
  } catch (e) {
    return { ok: false, error: `Couldn't reach WhatsApp: ${(e as Error).message}`.slice(0, 400) };
  }
}
