import { useTranslation } from "../i18n";
import { useState } from "react";
import {
  LayoutDashboard,
  Wallet,
  BarChart3,
  ShoppingBag,
  Package,
  CalendarDays,
  ClipboardPenLine,
  Archive,
  Settings,
  LogOut,
  ChevronDown,
  ChevronsUpDown,
  Plus,
  Flower2,
  Menu,
  X,
  Sparkles,
} from "lucide-react";
import { Button } from "./UI";
import { pageEnabled } from "../../../shared/workspace.js";

export const nav = [
  ["overview", "Överblick", LayoutDashboard],
  ["sales", "Försäljning", ShoppingBag],
  ["inventory", "Inventory", Package],
  ["calendar", "Kalender", CalendarDays],
  ["commissions", "Commissions", ClipboardPenLine],
  ["history", "Historik", Archive],
  ["expenses", "Ekonomi", Wallet],
  ["analytics", "Statistik", BarChart3],
  ["settings", "Inställningar", Settings],
];
export default function Layout({
  shop,
  shops,
  user,
  page,
  navigate,
  switchShop,
  onNewShop,
  logout,
  children,
}) {
  const { t: tr } = useTranslation();
  const [open, setOpen] = useState(false),
    [mobile, setMobile] = useState(false);
  const choose = (page) => {
    navigate(page);
    setMobile(false);
    setOpen(false);
  };
  return (
    <div className="app-shell" data-theme={shop.theme}>
      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <button className="brand" onClick={() => choose("overview")}>
          <span className="brand-mark">
            <Flower2 size={26} strokeWidth={1.6} />
          </span>
          <span>
            Artist Alley<span>HUB</span>
          </span>
        </button>
        <button
          className="mobile-close icon-btn"
          aria-label={tr("Stäng meny")}
          onClick={() => setMobile(false)}
        >
          <X />
        </button>
        <div className="shop-switcher">
          <button
            className="shop-trigger"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            <div className="shop-avatar">
              {shop.logo ? (
                <img src={shop.logo} alt="" />
              ) : (
                shop.name.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="shop-title">
              <strong>{shop.name}</strong>
              <small>
                {shop.role === "owner" ? tr("Ägare") : tr("Medlem")}
              </small>
            </div>
            <ChevronsUpDown size={16} />
          </button>
          {open && (
            <div className="shop-menu">
              {shops.map((item) => (
                <button
                  key={item.id}
                  className={item.id === shop.id ? "selected" : ""}
                  onClick={() => {
                    switchShop(item.id);
                    setOpen(false);
                    setMobile(false);
                  }}
                >
                  <span className="shop-dot" data-theme={item.theme} />
                  {item.name}
                  {item.id === shop.id && <span>✓</span>}
                </button>
              ))}
              <button
                onClick={() => {
                  onNewShop();
                  setOpen(false);
                  setMobile(false);
                }}
              >
                <Plus size={16} />
                {tr(" Skapa butik")}
              </button>
            </div>
          )}
        </div>
        <nav aria-label={tr("Huvudmeny")}>
          {nav
            .filter(([key]) => pageEnabled(shop, key))
            .map(([key, label, Icon]) => (
              <button
                key={key}
                className={page === key ? "active" : ""}
                onClick={() => choose(key)}
                aria-current={page === key ? "page" : undefined}
              >
                <Icon size={19} />
                {tr(label)}
              </button>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-box">
            <Sparkles size={17} />
            <div>
              <strong>{tr("Demoläge")}</strong>
              <small>{tr("Data återställs vid serveromstart.")}</small>
            </div>
          </div>
          <div className="user-box">
            <span className="user-avatar">{user.name[0]?.toUpperCase()}</span>
            <div>
              <strong>{user.name}</strong>
              <small>{user.demo ? tr("Demokonto") : tr("Testkonto")}</small>
            </div>
            <Button variant="icon" aria-label={tr("Logga ut")} onClick={logout}>
              <LogOut size={18} />
            </Button>
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          className="nav-overlay"
          aria-label={tr("Stäng meny")}
          onClick={() => setMobile(false)}
        />
      )}
      <main>
        <header className="topbar">
          <div className="topbar-start">
            <Button
              variant="icon"
              className="mobile-menu"
              aria-label={tr("Öppna meny")}
              onClick={() => setMobile(true)}
            >
              <Menu size={23} />
            </Button>
            <span className="breadcrumb">
              {shop.name} <ChevronDown size={13} className="breadcrumb-arrow" />{" "}
              <strong>
                {tr(
                  page === "billing"
                    ? "Abonnemang"
                    : nav.find((n) => n[0] === page)?.[1],
                )}
              </strong>
            </span>
          </div>
          <div className="topbar-end">
            <span className="currency-badge">{shop.currency}</span>
            <button
              className="top-avatar"
              title={tr("Butiksinställningar")}
              onClick={() => choose("settings")}
              aria-label={tr("Butiksinställningar")}
            >
              {shop.logo ? (
                <img src={shop.logo} alt="" />
              ) : (
                <Settings size={19} />
              )}
            </button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
