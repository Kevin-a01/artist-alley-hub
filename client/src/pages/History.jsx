import { useTranslation } from "../i18n";
import { useState } from "react";
import {
  Archive,
  ChevronLeft,
  ArrowUpRight,
  Coins,
  ShoppingBag,
  Search,
} from "lucide-react";
import { Button, Panel, Empty, Stat } from "../components/UI";
import { SalesTable } from "./Sales";
import { dateText, money, salesValue } from "../utils";
export default function History({ shop }) {
  const { t: tr, locale } = useTranslation();
  const [selected, setSelected] = useState(null),
    [search, setSearch] = useState("");
  const archive = shop.archives.find((a) => a.id === selected),
    rows = shop.archives.filter((a) =>
      a.name.toLowerCase().includes(search.toLowerCase()),
    );
  if (archive)
    return (
      <>
        <Button
          variant="secondary"
          icon={ChevronLeft}
          onClick={() => setSelected(null)}
        >
          {tr("Tillbaka till historik")}
        </Button>
        <div className="page-heading">
          <div>
            <h1>{archive.name}</h1>
            <p>
              {dateText(archive.date, locale)}
              {archive.eventId &&
                shop.events.some((event) => event.id === archive.eventId) &&
                " · " +
                  shop.events.find((event) => event.id === archive.eventId)
                    .name}
            </p>
          </div>
        </div>
        <div className="stats-grid three">
          <Stat
            icon={Coins}
            label={tr("Försäljningsvärde")}
            value={money(salesValue(archive.sales), archive.currency, locale)}
            detail={tr("Arkiverad försäljning")}
            tone="accent"
          />
          <Stat
            icon={ShoppingBag}
            label={tr("Sålda produkter")}
            value={
              archive.sales.reduce((s, r) => s + r.quantity, 0) + tr(" st")
            }
            detail={archive.sales.length + tr(" registreringar")}
          />
          <Stat
            icon={Archive}
            label="Makers"
            value={new Set(archive.sales.map((s) => s.maker)).size}
            detail={tr("Registrerade på försäljningarna")}
          />
        </div>
        <Panel title={tr("Försäljningsdetaljer")} icon={Archive}>
          <SalesTable rows={archive.sales} currency={archive.currency} />
        </Panel>
        <div className="dashboard-grid">
          {[
            ["maker", tr("Fördelning per maker")],
            ["payment", tr("Betalsätt")],
          ].map(([key, title]) => (
            <Panel key={key} title={title}>
              <div className="payment-list">
                {[...new Set(archive.sales.map((s) => s[key]))].map((name) => (
                  <div key={name}>
                    <span>{name}</span>
                    <strong>
                      {money(
                        salesValue(
                          archive.sales.filter((s) => s[key] === name),
                        ),
                        archive.currency,
                        locale,
                      )}
                    </strong>
                  </div>
                ))}
              </div>
            </Panel>
          ))}
        </div>
      </>
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{tr("Historik")}</h1>
          <p>{tr("Se tillbaka på försäljningen från tidigare konvent.")}</p>
        </div>
      </div>
      <label className="search">
        <Search size={18} />
        <input
          aria-label={tr("Sök konvent")}
          placeholder={tr("Sök konvent")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="history-grid">
        {rows.map((a) => (
          <button
            key={a.id}
            onClick={() => setSelected(a.id)}
            className="history-card"
          >
            <span className="list-icon">
              <Archive size={23} />
            </span>
            <div>
              <h3>{a.name}</h3>
              <small>{dateText(a.date, locale)}</small>
            </div>
            <ArrowUpRight size={20} />
            <div className="history-total">
              <strong>{money(salesValue(a.sales), a.currency, locale)}</strong>
              <span>
                {a.sales.reduce((s, r) => s + r.quantity, 0)}
                {tr(" sålda produkter")}
              </span>
            </div>
          </button>
        ))}
      </div>
      {!rows.length && (
        <Empty
          icon={Archive}
          title={tr("Inga konvent i historiken")}
          detail={tr("Arkivera en försäljning för att se den här.")}
        />
      )}
    </>
  );
}
