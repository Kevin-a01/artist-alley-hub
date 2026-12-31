import { useEffect, useRef, useState } from "react";
import { Flower2, X } from "lucide-react";
import { api } from "./api";
import Layout from "./components/Layout";
import {
  Button,
  Modal,
  Field,
  FormActions,
  ErrorText,
  useFormSubmit,
} from "./components/UI";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Sales from "./pages/Sales";
import Calendar from "./pages/Calendar";
import History from "./pages/History";
import Commissions from "./pages/Commissions";
import Settings from "./pages/Settings";
import { currencies, themeOptions } from "./utils";

const pages = {
  overview: Dashboard,
  inventory: Inventory,
  sales: Sales,
  calendar: Calendar,
  history: History,
  commissions: Commissions,
  settings: Settings,
};
const TOKEN = "artist-alley-hub-token",
  SHOP = "artist-alley-hub-shop";
const summary = (shop) =>
  Object.fromEntries(
    ["id", "name", "logo", "theme", "currency", "role"].map((k) => [
      k,
      shop[k],
    ]),
  );
function CreateShop({ create, onClose }) {
  const [values, setValues] = useState({
    name: "",
    theme: "sage",
    currency: "SEK",
  });
  const update = (k, v) => setValues((s) => ({ ...s, [k]: v }));
  const form = useFormSubmit(onClose, create);
  return (
    <Modal
      title="Skapa en ny butik"
      subtitle="En separat arbetsyta med egna produkter och inställningar."
      onClose={onClose}
    >
      <form className="stack" onSubmit={(e) => form.submit(e, values)}>
        <Field label="Butiksnamn">
          <input
            required
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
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
        <Field label="Färgtema">
          <select
            value={values.theme}
            onChange={(e) => update("theme", e.target.value)}
          >
            {themeOptions.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <ErrorText message={form.error} />
        <FormActions busy={form.busy} onClose={onClose} label="Skapa butik" />
      </form>
    </Modal>
  );
}
export default function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN) || ""),
    [user, setUser] = useState(null),
    [shops, setShops] = useState([]),
    [shopId, setShopId] = useState(""),
    [shop, setShop] = useState(null),
    [page, setPage] = useState("overview"),
    [error, setError] = useState(""),
    [newShop, setNewShop] = useState(false),
    [loading, setLoading] = useState(!!token),
    [retry, setRetry] = useState(0),
    [busy, setBusy] = useState(false);
  const locked = useRef(false),
    activeId = useRef(""),
    activeToken = useRef(token);
  function choose(id) {
    activeId.current = id;
    setShopId(id);
    setShop(null);
    setPage("overview");
    setError("");
    sessionStorage.setItem(SHOP, id);
  }
  function logoutLocal() {
    activeToken.current = "";
    activeId.current = "";
    sessionStorage.removeItem(TOKEN);
    sessionStorage.removeItem(SHOP);
    setToken("");
    setUser(null);
    setShop(null);
    setShops([]);
    setShopId("");
    setNewShop(false);
    setLoading(false);
  }
  function accept(result) {
    activeToken.current = result.token;
    sessionStorage.setItem(TOKEN, result.token);
    setToken(result.token);
    setUser(result.user);
    setShops(result.shops);
    choose(
      result.shops.find((s) => s.id === sessionStorage.getItem(SHOP))?.id ||
        result.shops[0]?.id ||
        "",
    );
    setLoading(false);
  }
  useEffect(() => {
    if (!token || user) return;
    const controller = new AbortController();
    api("/me", { token, signal: controller.signal })
      .then((result) => {
        setUser(result.user);
        setShops(result.shops);
        choose(
          result.shops.find((s) => s.id === sessionStorage.getItem(SHOP))?.id ||
            result.shops[0]?.id ||
            "",
        );
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        if (err.status === 401) logoutLocal();
        else {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [token, user, retry]);
  useEffect(() => {
    if (!token || !shopId) return;
    const controller = new AbortController();
    api("/shops/" + shopId, { token, signal: controller.signal })
      .then((result) => {
        if (activeId.current === shopId) setShop(result);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        if (err.status === 401) logoutLocal();
        else setError(err.message);
      });
    return () => controller.abort();
  }, [token, shopId, retry]);
  function navigate(next) {
    setPage(next);
    setError("");
    window.scrollTo(0, 0);
  }
  async function mutate(path, method, body) {
    if (locked.current) throw new Error("Vänta tills ändringen har sparats.");
    const id = shopId,
      currentToken = token;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await api("/shops/" + id + path, {
        token: currentToken,
        method,
        body,
      });
      if (activeToken.current === currentToken && activeId.current === id) {
        setShop(result);
        setShops((s) =>
          s.map((entry) => (entry.id === id ? summary(result) : entry)),
        );
      }
      return result;
    } catch (err) {
      if (activeToken.current === currentToken) {
        if (err.status === 401) logoutLocal();
        else setError(err.message);
      }
      throw err;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  async function create(body) {
    if (locked.current) throw new Error("Vänta tills ändringen har sparats.");
    const currentToken = token;
    locked.current = true;
    setBusy(true);
    try {
      const result = await api("/shops", { token, method: "POST", body });
      if (activeToken.current === currentToken) {
        setShops((s) => [...s, summary(result)]);
        choose(result.id);
      }
      return result;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function logout() {
    if (locked.current) return;
    api("/auth/logout", { token, method: "POST" }).catch(() => {});
    logoutLocal();
  }
  const errorBanner = error && (
    <div className="error global-error" role="alert">
      <span>{error}</span>
      <Button
        variant="icon"
        aria-label="Stäng felmeddelande"
        onClick={() => setError("")}
      >
        <X size={17} />
      </Button>
    </div>
  );
  if (!token) return <Auth onLogin={accept} />;
  if (loading || !user || !shop)
    return (
      <div className="loading-screen" data-theme="sage">
        <Flower2 size={35} />
        <h2>
          {error
            ? "Kunde inte öppna arbetsytan"
            : user && !shopId
              ? "Skapa din första butik"
              : "Laddar arbetsytan…"}
        </h2>
        {errorBanner}
        {error && (
          <Button
            onClick={() => {
              setError("");
              setRetry((s) => s + 1);
            }}
          >
            Försök igen
          </Button>
        )}
        {user && !shopId && (
          <Button onClick={() => setNewShop(true)}>Skapa butik</Button>
        )}
        <Button variant="secondary" onClick={logout}>
          Logga ut
        </Button>
        {newShop && (
          <CreateShop create={create} onClose={() => setNewShop(false)} />
        )}
      </div>
    );
  const Page = pages[page];
  return (
    <Layout
      shop={shop}
      shops={shops}
      user={user}
      page={page}
      navigate={navigate}
      switchShop={(id) => {
        if (!locked.current && id !== shopId) choose(id);
      }}
      onNewShop={() => setNewShop(true)}
      logout={logout}
    >
      {errorBanner}
      {busy && (
        <div className="saving-indicator" role="status">
          Sparar…
        </div>
      )}
      <Page
        key={shop.id + ":" + page}
        shop={shop}
        user={user}
        navigate={navigate}
        mutate={mutate}
      />
      {newShop && (
        <CreateShop create={create} onClose={() => setNewShop(false)} />
      )}
    </Layout>
  );
}
