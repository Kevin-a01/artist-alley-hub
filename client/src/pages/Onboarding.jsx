import { useTranslation } from "../i18n";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Flower2 } from "lucide-react";
import { Button, Field, ErrorText, Modal } from "../components/UI";
import {
  TemplateChoices,
  ModuleChoices,
  ThemeChoices,
} from "../components/WorkspaceOptions";
import {
  templates,
  moduleOptions,
  starterModules,
  starterDashboard,
} from "../../../shared/workspace.js";
import { currencies, themeOptions } from "../utils";

const steps = ["Din butik", "Funktioner", "Utseende", "Sammanfattning"];

// Skapa butiken först när alla steg är klara. Inget halvfärdigt butikobjekt
// behöver sparas i servern om användaren avbryter guiden.
export default function Onboarding({ create, onClose, logout }) {
  const { t: tr } = useTranslation();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({
    name: "",
    currency: "SEK",
    template: "artist-alley",
    modules: starterModules(),
    theme: "sage",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = (key, value) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  const template = templates.find((item) => item.id === values.template);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (step < 3) {
      if (step === 0 && !values.name.trim()) {
        setError("Ange ett butiksnamn.");
        return;
      }
      setError("");
      setStep(step + 1);
      return;
    }
    setBusy(true);
    setError("");
    try {
      await create({ ...values, dashboard: starterDashboard(values.modules) });
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const content = (
    <form className="onboarding-form stack" onSubmit={submit}>
      <ol className="workspace-steps" aria-label={tr("Steg i konfigureringen")}>
        {steps.map((label, i) => (
          <li
            key={label}
            className={i <= step ? "reached" : ""}
            aria-current={i === step ? "step" : undefined}
          >
            <span>{i < step ? <Check size={14} /> : i + 1}</span>
            <small>{tr(label)}</small>
          </li>
        ))}
      </ol>
      <div className="workspace-step-content" key={step}>
        {step === 0 && (
          <>
            <h2>{tr("Berätta om din butik")}</h2>
            <p>
              {tr(
                "Välj en mall så får du passande kategorier och rekommenderade funktioner.",
              )}
            </p>
            <div className="form-grid">
              <Field label={tr("Butiksnamn")}>
                <input
                  required
                  maxLength={120}
                  value={values.name}
                  placeholder={tr("Min kreativa studio")}
                  onChange={(e) => update("name", e.target.value)}
                />
              </Field>
              <Field label={tr("Valuta")}>
                <select
                  value={values.currency}
                  onChange={(e) => update("currency", e.target.value)}
                >
                  {currencies.map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
              </Field>
            </div>
            <TemplateChoices
              value={values.template}
              onChange={(next) => {
                if (next.id !== values.template)
                  setValues((prev) => ({
                    ...prev,
                    template: next.id,
                    modules: starterModules(next),
                  }));
              }}
            />
          </>
        )}
        {step === 1 && (
          <>
            <h2>{tr("Vad vill du arbeta med?")}</h2>
            <p>
              {tr(
                "Vi har föreslagit funktioner utifrån mallen. Ändra fritt, även efter att butiken skapats.",
              )}
            </p>
            <ModuleChoices
              modules={values.modules}
              onChange={(v) => update("modules", v)}
            />
            <p className="workspace-note">
              {tr(
                "Tillverkningsmål kräver Inventory. Överblick och Inställningar finns alltid.",
              )}
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <h2>{tr("Gör arbetsytan till din egen")}</h2>
            <p>
              {tr(
                "Välj ett färgtema. Du kan lägga till din logga och anpassa temat senare.",
              )}
            </p>
            <ThemeChoices
              value={values.theme}
              onChange={(v) => update("theme", v)}
            />
          </>
        )}
        {step === 3 && (
          <>
            <h2>{tr("Din arbetsyta är nästan klar")}</h2>
            <p>{tr("Kontrollera dina val innan du skapar butiken.")}</p>
            <div className="workspace-summary" data-theme={values.theme}>
              <div className="workspace-summary-title">
                <span className="shop-avatar">
                  {values.name.trim().slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <h3>{values.name}</h3>
                  <small>
                    {tr(template.label)} · {values.currency} ·{" "}
                    {tr(themeOptions.find(([id]) => id === values.theme)?.[1])}
                  </small>
                </div>
              </div>
              <strong>{tr("Aktiva funktioner")}</strong>
              <div className="workspace-tags">
                {moduleOptions
                  .filter(([id]) => values.modules[id])
                  .map(([id, label]) => (
                    <span className="chip" key={id}>
                      {tr(label)}
                    </span>
                  ))}
                {!Object.values(values.modules).some(Boolean) && (
                  <small>{tr("Inga extra funktioner valda.")}</small>
                )}
              </div>
              <strong>{tr("Föreslagna produktkategorier")}</strong>
              <div className="workspace-tags">
                {template.categories.map((label) => (
                  <span className="chip" key={label}>
                    {tr(label)}
                  </span>
                ))}
                {!template.categories.length && (
                  <small>{tr("Inga förvalda kategorier.")}</small>
                )}
              </div>
            </div>
            <p className="workspace-note">
              {tr(
                "Butiken börjar utan exempelprodukter eller försäljningar. Alla val kan anpassas i Inställningar.",
              )}
            </p>
          </>
        )}
      </div>
      <ErrorText message={error} />
      <div className="workspace-actions">
        <Button
          variant="secondary"
          icon={ArrowLeft}
          disabled={busy || step === 0}
          onClick={() => {
            setError("");
            setStep(step - 1);
          }}
        >
          {tr("Tillbaka")}
        </Button>
        <Button type="submit" disabled={busy}>
          {busy
            ? tr("Skapar…")
            : step === 3
              ? tr("Skapa arbetsyta")
              : tr("Fortsätt")}{" "}
          <ArrowRight size={17} />
        </Button>
      </div>
    </form>
  );
  if (onClose)
    return (
      <Modal
        title={tr("Skapa en ny butik")}
        onClose={() => !busy && onClose()}
        wide
      >
        {content}
      </Modal>
    );
  return (
    <div className="onboarding-page" data-theme="sage">
      <header className="onboarding-header">
        <div className="brand">
          <span className="brand-mark">
            <Flower2 size={26} />
          </span>
          <span>
            Artist Alley<span>HUB</span>
          </span>
        </div>
        <Button variant="secondary" disabled={busy} onClick={logout}>
          {tr("Logga ut")}
        </Button>
      </header>
      <section className="onboarding-card">
        <h1>{tr("Skapa din arbetsyta")}</h1>
        {content}
      </section>
      <p className="workspace-note">
        {tr("Demoläge – data sparas tills servern startas om.")}
      </p>
    </div>
  );
}
