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
import { currencies } from "../utils";

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState("login"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    shopName: "",
    currency: "SEK",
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
        body: which === "demo" ? {} : values,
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
            <Sparkles size={16} /> Ditt kreativa företags workspace
          </span>
          <h1>
            Mer tid att skapa.
            <br />
            Mindre tid att räkna.
          </h1>
          <p>
            Samla produkter, konvent, försäljning och specialbeställningar i en
            arbetsyta som känns som din egen butik.
          </p>
          <div className="auth-feature-grid">
            {[
              [ShoppingBag, "Försäljning", "Registrera på konvent"],
              [Package, "Inventory", "Planera nästa kollektion"],
              [CalendarDays, "Kalender", "Håll koll på events"],
              [Palette, "Din butik", "Egna färger och makers"],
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
          <CheckCircle2 size={16} /> Skapat för Artist Alley · Demo utan
          betalningar
        </div>
      </div>
      <div className="auth-right">
        <div className="auth-card">
          <span className="mini-brand">
            <Flower2 size={24} />
          </span>
          <h2>{mode === "login" ? "Välkommen tillbaka" : "Skapa din butik"}</h2>
          <p>
            {mode === "login"
              ? "Logga in på ditt testkonto eller prova en exempelbutik."
              : "Testa en egen butik med helt separerad data."}
          </p>
          <Button
            className="demo-button"
            icon={Sparkles}
            disabled={busy}
            onClick={() => enter("demo")}
          >
            Prova demo <ArrowRight size={18} />
          </Button>
          <div className="or-divider">eller med testkonto</div>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              enter(mode === "login" ? "login" : "register");
            }}
          >
            {mode === "register" && (
              <>
                <Field label="Ditt namn">
                  <input
                    required
                    value={values.name}
                    onChange={(e) => update("name", e.target.value)}
                    placeholder="Alex"
                  />
                </Field>
                <Field label="Butiksnamn">
                  <input
                    required
                    value={values.shopName}
                    onChange={(e) => update("shopName", e.target.value)}
                    placeholder="Min kreativa studio"
                  />
                </Field>
                <Field label="Valuta">
                  <select
                    value={values.currency}
                    onChange={(e) => update("currency", e.target.value)}
                  >
                    {currencies.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
              </>
            )}
            <Field label="E-post">
              <input
                type="email"
                required
                autoComplete="email"
                value={values.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="demo@example.com"
              />
            </Field>
            <Field label="Lösenord">
              <input
                type="password"
                required
                minLength={mode === "register" ? 8 : undefined}
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                value={values.password}
                onChange={(e) => update("password", e.target.value)}
                placeholder="Använd ett testlösenord"
              />
            </Field>
            <ErrorText message={error} />
            <Button type="submit" disabled={busy}>
              {busy
                ? "Laddar…"
                : mode === "login"
                  ? "Logga in"
                  : "Skapa testkonto"}
            </Button>
          </form>
          <p className="auth-toggle">
            {mode === "login" ? "Inget konto än?" : "Har du ett konto?"}{" "}
            <button
              className="text-link"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Skapa konto" : "Logga in"}
            </button>
          </p>
          <small className="demo-notice">
            Testmiljö: använd inte riktiga lösenord eller personuppgifter.
          </small>
        </div>
      </div>
    </div>
  );
}
