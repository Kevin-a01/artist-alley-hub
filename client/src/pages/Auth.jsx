import { useTranslation, LanguageSelect } from "../i18n";
import { useState } from "react";
import {
  Flower2,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  CalendarDays,
  Package,
  Palette,
  CheckCircle2,
} from "lucide-react";
import { api } from "../api";
import { Button, Field, ErrorText } from "../components/UI";

export default function Auth({ onLogin }) {
  const { t: tr, language } = useTranslation();
  const [mode, setMode] = useState("login"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
  });
  const update = (key, value) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  async function enter(which) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api("/auth/" + which, {
        method: "POST",
        body: which === "demo" ? { language } : { ...values, language },
      });
      onLogin(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page" data-theme="sage">
      <div className="auth-intro">
        <div className="brand">
          <span className="brand-mark">
            <Flower2 size={29} strokeWidth={1.5} />
          </span>
          <span>
            Artist Alley<span>HUB</span>
          </span>
        </div>
        <div className="auth-story">
          <span className="auth-kicker">
            <Sparkles size={16} />
            {tr(" Ditt kreativa företags workspace")}
          </span>
          <h1>
            {tr("Mer tid att skapa.")}
            <br />
            {tr("Mindre tid att räkna.")}
          </h1>
          <p>
            {tr(
              "Samla produkter, konvent, försäljning och specialbeställningar i en arbetsyta som känns som din egen butik.",
            )}
          </p>
          <div className="auth-feature-grid">
            {[
              [ShoppingBag, tr("Försäljning"), tr("Registrera på konvent")],
              [Package, "Inventory", tr("Planera nästa kollektion")],
              [CalendarDays, tr("Kalender"), tr("Håll koll på events")],
              [Palette, tr("Din butik"), tr("Egna färger och makers")],
            ].map(([Icon, title, desc]) => (
              <div key={title}>
                <span>
                  <Icon size={21} />
                </span>
                <div>
                  <strong>{title}</strong>
                  <small>{desc}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="auth-footer">
          <CheckCircle2 size={16} />
          {tr(" Skapat för Artist Alley · Demo utan betalningar")}
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <span className="mini-brand">
            <Flower2 size={24} />
          </span>
          <h2>
            {mode === "login"
              ? tr("Välkommen tillbaka")
              : tr("Skapa ditt konto")}
          </h2>
          <p>
            {mode === "login"
              ? tr("Logga in på ditt testkonto eller prova en exempelbutik.")
              : tr(
                  "Skapa ett testkonto och välj sedan hur din butik ska fungera.",
                )}
          </p>
          {mode === "register" && (
            <div className="notice">
              {tr(
                "30 dagar gratis, sedan 49 kr/mån. Demoversionen tar inte betalt.",
              )}
            </div>
          )}
          <LanguageSelect disabled={busy} />
          <Button
            className="demo-button"
            icon={Sparkles}
            disabled={busy}
            onClick={() => enter("demo")}
          >
            {tr("Prova demo ")}
            <ArrowRight size={18} />
          </Button>
          <div className="or-divider">{tr("eller med testkonto")}</div>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              enter(mode === "login" ? "login" : "register");
            }}
          >
            {mode === "register" && (
              <>
                <Field label={tr("Ditt namn")}>
                  <input
                    required
                    value={values.name}
                    onChange={(e) => update("name", e.target.value)}
                    placeholder="Alex"
                  />
                </Field>
              </>
            )}
            <Field label={tr("E-post")}>
              <input
                type="email"
                required
                autoComplete="email"
                value={values.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="demo@example.com"
              />
            </Field>
            <Field label={tr("Lösenord")}>
              <input
                type="password"
                required
                minLength={mode === "register" ? 8 : undefined}
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                value={values.password}
                onChange={(e) => update("password", e.target.value)}
                placeholder={tr("Använd ett testlösenord")}
              />
            </Field>
            <ErrorText message={error} />
            <Button type="submit" disabled={busy}>
              {busy
                ? tr("Laddar…")
                : mode === "login"
                  ? tr("Logga in")
                  : tr("Skapa testkonto")}
            </Button>
          </form>
          <p className="auth-toggle">
            {mode === "login" ? tr("Inget konto än?") : tr("Har du ett konto?")}{" "}
            <button
              className="text-link"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login" ? tr("Skapa konto") : tr("Logga in")}
            </button>
          </p>
          <small className="demo-notice">
            {tr(
              "Testmiljö: använd inte riktiga lösenord eller personuppgifter.",
            )}
          </small>
        </div>
      </div>
    </div>
  );
}
