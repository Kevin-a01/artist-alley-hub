import { hasFinancialRecords } from "../../../shared/finance.js";
import { useTranslation, LanguageSelect } from "../i18n";
import { useState } from "react";
import {
  Palette,
  Users,
  Plus,
  X,
  Save,
  Store,
  LayoutDashboard,
  SlidersHorizontal,
  CreditCard,
} from "lucide-react";
import {
  Button,
  Panel,
  Field,
  ImagePicker,
  ErrorText,
  useFormSubmit,
} from "../components/UI";
import { currencies } from "../utils";
import {
  ModuleChoices,
  DashboardChoices,
  ThemeChoices,
} from "../components/WorkspaceOptions";
import { templates } from "../../../shared/workspace.js";
function OptionEditor({ options, onChange, title, detail }) {
  const { t: tr } = useTranslation();
  return (
    <Panel title={title}>
      <p className="muted">{detail}</p>
      <div className="stack">
        {options.map((option, i) => (
          <div className="option-edit" key={option.id || "new-" + i}>
            <input
              aria-label={title + " " + (i + 1)}
              required
              maxLength={60}
              value={option.name}
              onChange={(e) =>
                onChange(
                  options.map((v, j) =>
                    j === i ? { ...v, name: e.target.value } : v,
                  ),
                )
              }
            />
            <Button
              variant="icon"
              aria-label={tr("Ta bort alternativ ") + (i + 1)}
              onClick={() => onChange(options.filter((_, j) => j !== i))}
            >
              <X size={18} />
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          icon={Plus}
          onClick={() => onChange([...options, { id: "", name: "" }])}
        >
          {tr("Lägg till alternativ")}
        </Button>
      </div>
    </Panel>
  );
}
// Alla konton, även medlemmar, får byta sitt eget språk.
function AccountPreferences({ saveLanguage }) {
  const { t: tr, language } = useTranslation();
  const [selected, setSelected] = useState(language);
  const [saved, setSaved] = useState(false);
  const form = useFormSubmit(
    () => setSaved(true),
    () => saveLanguage(selected),
  );
  return (
    <Panel title={tr("Kontoinställningar")}>
      <p className="muted">
        {tr(
          "Välj språk för ditt konto. Det påverkar inte andra medlemmar i butiken.",
        )}
      </p>
      <form
        className="account-language-form"
        onSubmit={(e) => form.submit(e, selected)}
      >
        <LanguageSelect
          value={selected}
          disabled={form.busy}
          onChange={(v) => {
            setSelected(v);
            setSaved(false);
          }}
        />
        <Button
          type="submit"
          disabled={form.busy || selected === language}
          icon={Save}
        >
          {tr("Spara")}
        </Button>
      </form>
      <ErrorText message={form.error} />
      {saved && (
        <p role="status" className="workspace-note">
          {tr("Språket har sparats.")}
        </p>
      )}
    </Panel>
  );
}

export default function Settings({ shop, mutate, saveLanguage, navigate }) {
  const { t: tr } = useTranslation();
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      [
        "name",
        "description",
        "logo",
        "theme",
        "currency",
        "categories",
        "makers",
        "payments",
        "modules",
        "dashboard",
      ].map((key) => [key, shop[key]]),
    ),
  );
  const [email, setEmail] = useState(""),
    [saved, setSaved] = useState(false);
  const update = (key, v) => {
    setSaved(false);
    setValues((s) => ({ ...s, [key]: v }));
  };
  const form = useFormSubmit(
    () => setSaved(true),
    async (body) => {
      const next = await mutate("/settings", "PATCH", body);
      setValues(
        Object.fromEntries(Object.keys(values).map((key) => [key, next[key]])),
      );
    },
  );
  const memberForm = useFormSubmit(
    () => setEmail(""),
    (body) => mutate("/members", "POST", body),
  );
  const currencyLocked = hasFinancialRecords(shop);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{tr("Inställningar")}</h1>
          <p>{tr("Gör arbetsytan till er egen butik.")}</p>
        </div>
        <Button
          icon={CreditCard}
          variant="secondary"
          onClick={() => navigate("billing")}
        >
          {tr("Abonnemang")}
        </Button>
      </div>
      <AccountPreferences saveLanguage={saveLanguage} />
      {shop.role !== "owner" ? (
        <Panel title={shop.name} icon={Store}>
          <p>
            {tr(
              "Du är medlem. Endast butiksägaren kan ändra butikens inställningar.",
            )}
          </p>
        </Panel>
      ) : (
        <>
          <nav
            className="settings-section-nav"
            aria-label={tr("Inställningsavsnitt")}
          >
            <a href="#workspace-profile">{tr("Profil & utseende")}</a>
            <a href="#workspace-modules">{tr("Funktioner & överblick")}</a>
            <a href="#workspace-customization">{tr("Anpassning")}</a>
            <a href="#workspace-team">Team</a>
          </nav>
          <form className="stack" onSubmit={(e) => form.submit(e, values)}>
            <div className="dashboard-grid" id="workspace-profile">
              <Panel title={tr("Butiksprofil")} icon={Store}>
                <p className="workspace-note">
                  {tr("Startmall:")}{" "}
                  {tr(
                    templates.find((t) => t.id === shop.template)?.label ||
                      "Artist Alley",
                  )}
                </p>
                <div className="stack">
                  <Field label={tr("Butiksnamn")}>
                    <input
                      required
                      value={values.name}
                      onChange={(e) => update("name", e.target.value)}
                    />
                  </Field>
                  <Field label={tr("Beskrivning")}>
                    <textarea
                      rows={3}
                      maxLength={200}
                      value={values.description}
                      onChange={(e) => update("description", e.target.value)}
                    />
                  </Field>
                  <ImagePicker
                    label={tr("Butikslogga (valfritt)")}
                    value={values.logo}
                    onChange={(v) => update("logo", v)}
                  />
                  <Field
                    label={tr("Valuta")}
                    hint={
                      currencyLocked
                        ? tr(
                            "Valutan är låst eftersom butiken har ekonomiska poster.",
                          )
                        : undefined
                    }
                  >
                    <select
                      value={values.currency}
                      disabled={currencyLocked}
                      onChange={(e) => update("currency", e.target.value)}
                    >
                      {currencies.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </Field>
                </div>
              </Panel>
              <Panel title={tr("Färgtema")} icon={Palette}>
                <ThemeChoices
                  value={values.theme}
                  onChange={(v) => update("theme", v)}
                />
                <div className="theme-preview" data-theme={values.theme}>
                  <div>
                    <span className="shop-avatar">
                      {values.logo ? (
                        <img src={values.logo} alt="" />
                      ) : (
                        values.name.slice(0, 2).toUpperCase()
                      )}
                    </span>
                    <strong>{values.name || tr("Din butik")}</strong>
                  </div>
                  <div className="preview-cards">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span className="preview-button">
                    {tr("Förhandsvisning")}
                  </span>
                </div>
              </Panel>
            </div>
            <div
              className="dashboard-grid settings-workspace-grid"
              id="workspace-modules"
            >
              <Panel title={tr("Funktioner")} icon={SlidersHorizontal}>
                <p className="muted">
                  {tr(
                    "Välj funktioner för hela butiken. Avstängda funktioner döljs och data finns kvar när du aktiverar dem igen.",
                  )}
                </p>
                <ModuleChoices
                  modules={values.modules}
                  onChange={(v) => update("modules", v)}
                />
                <p className="workspace-note">
                  {tr(
                    "Tillverkningsmål kräver Inventory. Du kan fortfarande arkivera försäljning om Historik är avstängd, men behöver aktivera Historik för att se arkivet.",
                  )}
                </p>
              </Panel>
              <Panel title={tr("Anpassa överblick")} icon={LayoutDashboard}>
                <p className="muted">
                  {tr(
                    "Välj vilka kort och sammanfattningar du vill se. Det påverkar inte vilka funktioner ni kan använda.",
                  )}
                </p>
                <DashboardChoices
                  modules={values.modules}
                  dashboard={values.dashboard}
                  onChange={(v) => update("dashboard", v)}
                />
              </Panel>
            </div>
            <div className="settings-options" id="workspace-customization">
              <OptionEditor
                title={tr("Kategorier")}
                detail={tr("Ändra produktkategorier för er butik.")}
                options={values.categories}
                onChange={(v) => update("categories", v)}
              />
              <OptionEditor
                title="Makers"
                detail={tr(
                  "Namn på säljare, kreatörer eller gemensamma makers.",
                )}
                options={values.makers}
                onChange={(v) => update("makers", v)}
              />
              <OptionEditor
                title={tr("Betalsätt")}
                detail={tr("De betalsätt ni tar emot under event.")}
                options={values.payments}
                onChange={(v) => update("payments", v)}
              />
            </div>
            <ErrorText message={form.error} />
            <div className="save-row">
              {saved && (
                <span role="status">{tr("Inställningarna har sparats.")}</span>
              )}
              <Button type="submit" icon={Save} disabled={form.busy}>
                {tr("Spara inställningar")}
              </Button>
            </div>
          </form>
          <div id="workspace-team">
            <Panel title={tr("Butikens medlemmar")} icon={Users}>
              <p className="muted">
                {tr(
                  "Testa samarbete genom att lägga till ett befintligt testkonto. Ingen e-post skickas.",
                )}
              </p>
              <div className="member-list">
                {shop.members.map((m) => (
                  <div key={m.userId}>
                    <span className="user-avatar">{m.name[0]}</span>
                    <div>
                      <strong>{m.name}</strong>
                      <small>{m.email || tr("Demokonto")}</small>
                    </div>
                    <span className="chip">
                      {m.role === "owner" ? tr("Ägare") : tr("Medlem")}
                    </span>
                    {m.role === "member" && (
                      <Button
                        variant="icon"
                        aria-label={tr("Ta bort ") + m.name}
                        onClick={() => {
                          if (window.confirm(tr("Ta bort medlemskapet?")))
                            mutate("/members/" + m.userId, "DELETE").catch(
                              () => {},
                            );
                        }}
                      >
                        <X size={17} />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <form
                className="member-form"
                onSubmit={(e) => memberForm.submit(e, { email })}
              >
                <Field label={tr("E-post för testkonto")}>
                  <input
                    required
                    type="email"
                    placeholder="test@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </Field>
                <Button type="submit" icon={Plus} disabled={memberForm.busy}>
                  {tr("Lägg till medlem")}
                </Button>
              </form>
              <ErrorText message={memberForm.error} />
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
