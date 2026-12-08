// Used on the PO template screen (live) and when saving it (src/server/finance/po.ts).

/**
 * PO value = kits × rate of each line (as printed on the PO); the cheque / DD / NEFT rows must add up to it exactly
 * (to the rupee). Shared by the PO template screen (live check) and saving.
 */
export function poPaymentCheck(prices: number[], d: { kits: (number | null)[]; cheques: { amount: number | null }[] }) {
  const value = Math.round(prices.reduce((t, p, i) => t + (d.kits[i] ?? 0) * p, 0) * 100) / 100;
  const paid = Math.round(d.cheques.reduce((t, c) => t + (c.amount ?? 0), 0) * 100) / 100;
  const inr = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  if (value <= 0) return { ok: false as const, value, paid, error: "Enter the number of kits, so the PO value is known." };
  if (Math.abs(paid - value) >= 1)
    return {
      ok: false as const,
      value,
      paid,
      error: `The cheque / payment total (${inr(paid)}) must equal the PO value (${inr(value)}): ${paid < value ? `${inr(value - paid)} short` : `${inr(paid - value)} too much`}. The PO template is made only when they match.`,
    };
  return { ok: true as const, value, paid, error: "" };
}
