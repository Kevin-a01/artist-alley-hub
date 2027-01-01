import { dayMs, plan } from "../shared/billing.js";

// Endast dummy-servern får simulera betalning. Ersätt detta med verifierade
// betalningswebhooks och persistenta abonnemang när riktig betalning kopplas in.
export function newBilling(now) {
  return {
    trialUntil: now + plan.trialDays * dayMs,
    paidUntil: null,
    cancelAtPeriodEnd: false,
  };
}
export function changeDemoBilling(user, action, now) {
  const billing = user.billing;
  switch (action) {
    case "activate":
      // Upprepade klick på "aktivera" får inte lägga till flera perioder.
      if (!(billing.paidUntil > now))
        billing.paidUntil =
          Math.max(now, billing.trialUntil) + plan.periodDays * dayMs;
      billing.cancelAtPeriodEnd = false;
      return true;
    case "cancel":
      if (!(billing.paidUntil > now)) return false;
      billing.cancelAtPeriodEnd = true;
      return true;
    case "expire":
      if (!user.demo) return false;
      billing.trialUntil = now - 1;
      billing.paidUntil = null;
      billing.cancelAtPeriodEnd = false;
      return true;
    case "reset":
      if (!user.demo) return false;
      user.billing = newBilling(now);
      return true;
    default:
      return false;
  }
}
