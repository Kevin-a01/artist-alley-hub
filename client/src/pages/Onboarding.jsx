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
  defaultModules,
  defaultDashboard,
} from "../../../shared/workspace.js";
import { currencies, themeOptions } from "../utils";

const steps = ["Din butik", "Funktioner", "Utseende", "Sammanfattning"];

// Skapa butiken först när alla steg är klara. Inget halvfärdigt butikobjekt
// behöver sparas i servern om användaren avbryter guiden.
export default function Onboarding({ create, onClose, logout }) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({
    name: "",
    currency: "SEK",
    template: "artist-alley",
    modules: defaultModules(),
    dashboard: defaultDashboard(),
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
      await create(values);
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const content = (
    <form className="onboarding-form stack" onSubmit={submit}>
      <ol className="workspace-steps" aria-label="Steg i konfigureringen">
        {steps.map((label, i) => (
          <li
            key={label}
            className={i <= step ? "reached" : ""}
            aria-current={i === step ? "step" : undefined}
          >
            <span>{i < step ? <Check size={14} /> : i + 1}</span>
            <small>{label}</small>
          </li>
        ))}
      </ol>
      <div className="workspace-step-content" key={step}>
        {step === 0 && (
          <>
            <h2>Berätta om din butik</h2>
            <p>
              Välj en mall så får du passande kategorier och rekommenderade
              funktioner.
            </p>
            <div className="form-grid">
              <Field label="Butiksnamn">
                <input
                  required
                  maxLength={120}
                  value={values.name}
                  placeholder="Min kreativa studio"
                  onChange={(e) => update("name", e.target.value)}
                />
              </Field>
              <Field label="Valuta">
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
                    modules: defaultModules(next),
                  }));
              }}
            />
          </>
        )}
        {step === 1 && (
          <>
            <h2>Vad vill du arbeta med?</h2>
            <p>
              Vi har föreslagit funktioner utifrån mallen. Ändra fritt, även
              efter att butiken skapats.
            </p>
            <ModuleChoices
              modules={values.modules}
              onChange={(v) => update("modules", v)}
            />
            <p className="workspace-note">
              Tillverkningsmål kräver Inventory. Överblick och Inställningar
              finns alltid.
            </p>
          </>
        )}
        {step === 2 && (
          <>
            <h2>Gör arbetsytan till din egen</h2>
            <p>
              Välj ett färgtema. Du kan lägga till din logga och anpassa temat
              senare.
            </p>
            <ThemeChoices
              value={values.theme}
              onChange={(v) => update("theme", v)}
            />
          </>
        )}
        {step === 3 && (
          <>
            <h2>Din arbetsyta är nästan klar</h2>
            <p>Kontrollera dina val innan du skapar butiken.</p>
            <div className="workspace-summary" data-theme={values.theme}>
              <div className="workspace-summary-title">
                <span className="shop-avatar">
                  {values.name.trim().slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <h3>{values.name}</h3>
                  <small>
                    {template.label} · {values.currency} ·{" "}
                    {themeOptions.find(([id]) => id === values.theme)?.[1]}
                  </small>
                </div>
              </div>
              <strong>Aktiva funktioner</strong>
              <div className="workspace-tags">
                {moduleOptions
                  .filter(([id]) => values.modules[id])
                  .map(([id, label]) => (
                    <span className="chip" key={id}>
                      {label}
                    </span>
                  ))}
                {!Object.values(values.modules).some(Boolean) && (
                  <small>Inga extra funktioner valda.</small>
                )}
              </div>
              <strong>Föreslagna produktkategorier</strong>
              <div className="workspace-tags">
                {template.categories.map((label) => (
                  <span className="chip" key={label}>
                    {label}
                  </span>
                ))}
                {!template.categories.length && (
                  <small>Inga förvalda kategorier.</small>
                )}
              </div>
            </div>
            <p className="workspace-note">
              Butiken börjar utan exempelprodukter eller försäljningar. Alla val
              kan anpassas i Inställningar.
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
          Tillbaka
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Skapar…" : step === 3 ? "Skapa arbetsyta" : "Fortsätt"}{" "}
          <ArrowRight size={17} />
        </Button>
      </div>
    </form>
  );
  if (onClose)
    return (
      <Modal title="Skapa en ny butik" onClose={() => !busy && onClose()} wide>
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
          Logga ut
        </Button>
      </header>
      <section className="onboarding-card">
        <h1>Skapa din arbetsyta</h1>
        {content}
      </section>
      <p className="workspace-note">
        Demoläge – data sparas tills servern startas om.
      </p>
    </div>
  );
}
