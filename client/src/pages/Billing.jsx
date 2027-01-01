import { useState } from "react";
import { ArrowLeft, Check, CreditCard, LockKeyhole } from "lucide-react";
import { Button, ErrorText } from "../components/UI";
import { useTranslation } from "../i18n";
import { money } from "../utils";
import { hasAccess, plan, dayMs } from "../../../shared/billing.js";

export function ReadOnlyNotice({ shop, navigate }) {
  const { t: tr } = useTranslation();
  return (
    <section className="billing-notice" role="status">
      <LockKeyhole size={21} />
      <div>
        <strong>{tr("Arbetsytan är skrivskyddad")}</strong>
        <p>
          {tr(
            shop.role === "owner"
              ? "Din provperiod eller ditt abonnemang har gått ut. Du kan fortfarande visa och exportera dina uppgifter."
              : "Butiksägarens abonnemang har gått ut. Kontakta ägaren för att återställa skrivåtkomsten.",
          )}
        </p>
      </div>
      {shop.role === "owner" && (
        <Button onClick={() => navigate("billing")}>
          {tr("Hantera abonnemang")}
        </Button>
      )}
    </section>
  );
}

export default function Billing({
  user,
  shop,
  navigate,
  manageBilling,
  logout,
}) {
  const { t: tr, locale } = useTranslation();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const billing = user.billing;
  const accessible = hasAccess(billing);
  const status = accessible ? billing.status : "expired";
  const remaining = Math.max(
    0,
    Math.ceil((Date.parse(billing.accessEndsAt) - Date.now()) / dayMs),
  );
  const price = money(plan.priceCents, plan.currency, locale);
  const endDate = new Date(billing.accessEndsAt).toLocaleDateString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  async function act(action) {
    if (busy) return;
    if (
      action === "cancel" &&
      !window.confirm(tr("Avsluta demoabonnemanget vid periodens slut?"))
    )
      return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await manageBilling(action);
      setMessage("Abonnemanget har uppdaterats.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="billing-page">
      <div className="page-heading">
        <div>
          <h1>{tr("Abonnemang")}</h1>
          <p>{tr("Ett enkelt abonnemang för dina egna butiker.")}</p>
        </div>
        {shop ? (
          <Button
            icon={ArrowLeft}
            variant="secondary"
            onClick={() => navigate("overview")}
          >
            {tr("Till arbetsytan")}
          </Button>
        ) : (
          <Button variant="secondary" onClick={logout}>
            {tr("Logga ut")}
          </Button>
        )}
      </div>
      <div className="billing-card">
        <div className="billing-card-top">
          <span className="billing-plan-icon">
            <CreditCard size={24} />
          </span>
          <span
            className={
              "chip " + (status === "expired" ? "billing-expired" : "")
            }
          >
            {tr(
              status === "active"
                ? "Aktivt demoabonnemang"
                : status === "trial"
                  ? "Provperiod"
                  : "Åtkomst har gått ut",
            )}
          </span>
        </div>
        <h2>Artist Alley Hub</h2>
        <div className="billing-price">
          <strong>{price}</strong>
          <span> / {tr("månad")}</span>
        </div>
        <p className="muted">
          {tr(
            "30 dagar gratis, därefter ett månadsabonnemang. Inga betalningar genomförs i den här demonstrationen.",
          )}
        </p>
        <div className="billing-period">
          <div>
            <small>
              {tr(status === "trial" ? "Provperioden slutar" : "Åtkomst till")}
            </small>
            <strong>{endDate}</strong>
          </div>
          <div>
            <small>{tr("Dagar kvar")}</small>
            <strong>{remaining}</strong>
          </div>
        </div>
        <ul className="billing-features">
          {[
            "Alla dina egna butiker",
            "Försäljning och inventory",
            "Planering, commissions och statistik",
            "Anpassningsbar arbetsyta och team",
          ].map((text) => (
            <li key={text}>
              <Check size={17} />
              {tr(text)}
            </li>
          ))}
        </ul>
        {status === "active" ? (
          billing.cancelAtPeriodEnd ? (
            <>
              <p className="workspace-note">
                {tr(
                  "Avslutas vid periodens slut. Du behåller åtkomsten tills dess.",
                )}
              </p>
              <Button disabled={busy} onClick={() => act("activate")}>
                {tr("Återaktivera demoabonnemang")}
              </Button>
            </>
          ) : (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => act("cancel")}
            >
              {tr("Avsluta demoabonnemang")}
            </Button>
          )
        ) : (
          <Button
            icon={CreditCard}
            disabled={busy}
            onClick={() => act("activate")}
          >
            {tr("Aktivera demoabonnemang")}
          </Button>
        )}
        <p className="workspace-note">
          {tr(
            "Ingen debitering, inget kortnummer och ingen automatisk förnyelse i demoläget.",
          )}
        </p>
        <ErrorText message={error} />
        {message && (
          <p className="dashboard-layout-status" role="status">
            <Check size={16} />
            {tr(message)}
          </p>
        )}
      </div>
      {user.demo && (
        <details className="billing-demo-options">
          <summary>{tr("Testa betalväggen")}</summary>
          <p>
            {tr(
              "Simulera en utgången provperiod utan att radera butikens data. Återställ när du är klar.",
            )}
          </p>
          <div className="dashboard-heading-actions">
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => act("expire")}
            >
              {tr("Simulera utgången provperiod")}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => act("reset")}
            >
              {tr("Återställ provperiod")}
            </Button>
          </div>
        </details>
      )}
    </div>
  );
}
