import { useTranslation } from "./i18n";
import { useEffect, useRef, useState } from "react";
import { Flower2, X } from "lucide-react";
import { api } from "./api";
import Layout from "./components/Layout";
import { Button } from "./components/UI";
import Onboarding from "./pages/Onboarding";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Sales from "./pages/Sales";
import Calendar from "./pages/Calendar";
import History from "./pages/History";
import Commissions from "./pages/Commissions";
import Settings from "./pages/Settings";
import Finance from "./pages/Finance";
import Analytics from "./pages/Analytics";
import Billing, { ReadOnlyNotice } from "./pages/Billing";
import { hasAccess } from "../../shared/billing.js";
import { pageEnabled } from "../../shared/workspace.js";

const pages = {
  overview: Dashboard,
  inventory: Inventory,
  sales: Sales,
  calendar: Calendar,
  history: History,
  commissions: Commissions,
  settings: Settings,
  expenses: Finance,
  analytics: Analytics,
  billing: Billing,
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
export default function App() {
  const { t: tr, setLanguage } = useTranslation();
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
  const readOnly = !!shop?.billing && !hasAccess(shop.billing);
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
    setLanguage(result.user.language);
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
        setLanguage(result.user.language);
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
    setPage(shop && pageEnabled(shop, next) ? next : "overview");
    setError("");
    window.scrollTo(0, 0);
  }
  async function mutate(path, method, body, { quiet = false, signal } = {}) {
    if (readOnly || (shop?.billing && !hasAccess(shop.billing))) {
      const message =
        "Provperioden eller abonnemanget har gått ut. Arbetsytan är skrivskyddad.";
      if (!quiet) {
        setError(message);
        if (shop.role === "owner") setPage("billing");
      }
      throw Object.assign(new Error(message), { status: 402 });
    }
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
        signal,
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
        else if (err.status === 402 && activeId.current === id) {
          // Serverns abonnemangsbesked är auktoritativt, exempelvis efter ändring på annan enhet.
          setShop((previous) =>
            previous?.id === id
              ? {
                  ...previous,
                  billing: {
                    ...previous.billing,
                    status: "expired",
                    canWrite: false,
                    accessEndsAt: new Date(0).toISOString(),
                  },
                }
              : previous,
          );
          if (!quiet && shop.role === "owner") setPage("billing");
          if (!quiet) setError(err.message);
        } else if (!quiet) setError(err.message);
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
  // Uppdatera bara den egna kontopreferensen. Butikens data berörs inte.
  async function saveLanguage(language) {
    const currentToken = token;
    try {
      const result = await api("/me/language", {
        token,
        method: "PATCH",
        body: { language },
      });
      if (activeToken.current === currentToken) {
        setUser(result.user);
        setLanguage(result.user.language);
      }
    } catch (err) {
      if (err.status === 401 && activeToken.current === currentToken)
        logoutLocal();
      throw err;
    }
  }
  async function manageBilling(action) {
    if (locked.current) throw new Error("Vänta tills ändringen har sparats.");
    const currentToken = token,
      id = shopId;
    locked.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await api("/billing/demo", {
        token,
        method: "POST",
        body: { action },
      });
      if (activeToken.current !== currentToken) return;
      setUser(result.user);
      setShops(result.shops);
      if (id && activeId.current === id) {
        const updated = await api("/shops/" + id, { token: currentToken });
        if (activeId.current === id && activeToken.current === currentToken)
          setShop(updated);
      }
    } catch (err) {
      if (err.status === 401 && activeToken.current === currentToken)
        logoutLocal();
      throw err;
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
      <span>{tr(error)}</span>
      <Button
        variant="icon"
        aria-label={tr("Stäng felmeddelande")}
        onClick={() => setError("")}
      >
        <X size={17} />
      </Button>
    </div>
  );
  if (!token) return <Auth onLogin={accept} />;
  if (!loading && user && !shopId)
    return user.billing && !hasAccess(user.billing) ? (
      <div className="billing-standalone" data-theme="sage">
        <Billing user={user} manageBilling={manageBilling} logout={logout} />
      </div>
    ) : (
      <Onboarding create={create} logout={logout} />
    );
  if (loading || !user || !shop)
    return (
      <div className="loading-screen" data-theme="sage">
        <Flower2 size={35} />
        <h2>
          {error ? tr("Kunde inte öppna arbetsytan") : tr("Laddar arbetsytan…")}
        </h2>
        {errorBanner}
        {error && (
          <Button
            onClick={() => {
              setError("");
              setRetry((s) => s + 1);
            }}
          >
            {tr("Försök igen")}
          </Button>
        )}
        <Button variant="secondary" onClick={logout}>
          {tr("Logga ut")}
        </Button>
      </div>
    );
  // En avstängd modul får aldrig vara den aktiva sidan.
  const currentPage = pageEnabled(shop, page) ? page : "overview";
  const Page = pages[currentPage];
  return (
    <Layout
      shop={shop}
      shops={shops}
      user={user}
      page={currentPage}
      navigate={navigate}
      switchShop={(id) => {
        if (!locked.current && id !== shopId) choose(id);
      }}
      onNewShop={() => {
        if (user.billing && !hasAccess(user.billing)) navigate("billing");
        else setNewShop(true);
      }}
      logout={logout}
    >
      {errorBanner}
      {readOnly && currentPage !== "billing" && (
        <ReadOnlyNotice shop={shop} navigate={navigate} />
      )}
      {busy && (
        <div className="saving-indicator" role="status">
          {tr("Sparar…")}
        </div>
      )}
      <Page
        key={shop.id + ":" + currentPage}
        shop={shop}
        user={user}
        navigate={navigate}
        mutate={mutate}
        saveLanguage={saveLanguage}
        manageBilling={manageBilling}
        logout={logout}
        readOnly={readOnly}
      />
      {newShop && (
        <Onboarding create={create} onClose={() => setNewShop(false)} />
      )}
    </Layout>
  );
}
