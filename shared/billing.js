// Planen är gemensam för frontend och demo-API. Belopp i öre: 49 SEK/månad.
export const plan = Object.freeze({
  priceCents: 4900,
  currency: "SEK",
  trialDays: 30,
  periodDays: 30,
});
export const dayMs = 86400000;
export function billingSnapshot(billing, now = Date.now()) {
  const trialUntil = billing.trialUntil;
  const paidUntil = billing.paidUntil;
  const active = paidUntil != null && paidUntil > now;
  const trial = trialUntil > now;
  const status = active ? "active" : trial ? "trial" : "expired";
  const until = Math.max(trialUntil, paidUntil ?? 0);
  return {
    status,
    canWrite: status !== "expired",
    trialEndsAt: new Date(trialUntil).toISOString(),
    accessEndsAt: new Date(until).toISOString(),
    daysRemaining: Math.max(0, Math.ceil((until - now) / dayMs)),
    cancelAtPeriodEnd: !!billing.cancelAtPeriodEnd,
    demo: true,
  };
}
// Datumet används även i klienten så att en redan öppen sida visar rätt efter utgång.
export const hasAccess = (billing, now = Date.now()) =>
  !!billing && Date.parse(billing.accessEndsAt) > now;
