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
          Tillbaka till historik
        </Button>
        <div className="page-heading">
          <div>
            <h1>{archive.name}</h1>
            <p>{dateText(archive.date)}</p>
          </div>
        </div>
        <div className="stats-grid three">
          <Stat
            icon={Coins}
            label="Försäljningsvärde"
            value={money(salesValue(archive.sales), archive.currency)}
            detail="Arkiverad försäljning"
            tone="accent"
          />
          <Stat
            icon={ShoppingBag}
            label="Sålda produkter"
            value={archive.sales.reduce((s, r) => s + r.quantity, 0) + " st"}
            detail={archive.sales.length + " registreringar"}
          />
          <Stat
            icon={Archive}
            label="Makers"
            value={new Set(archive.sales.map((s) => s.maker)).size}
            detail="Registrerade på försäljningarna"
          />
        </div>
        <Panel title="Försäljningsdetaljer" icon={Archive}>
          <SalesTable rows={archive.sales} currency={archive.currency} />
        </Panel>
        <div className="dashboard-grid">
          {[
            ["maker", "Fördelning per maker"],
            ["payment", "Betalsätt"],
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
          <h1>Historik</h1>
          <p>Se tillbaka på försäljningen från tidigare konvent.</p>
        </div>
      </div>
      <label className="search">
        <Search size={18} />
        <input
          aria-label="Sök konvent"
          placeholder="Sök konvent"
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
              <small>{dateText(a.date)}</small>
            </div>
            <ArrowUpRight size={20} />
            <div className="history-total">
              <strong>{money(salesValue(a.sales), a.currency)}</strong>
              <span>
                {a.sales.reduce((s, r) => s + r.quantity, 0)} sålda produkter
              </span>
            </div>
          </button>
        ))}
      </div>
      {!rows.length && (
        <Empty
          icon={Archive}
          title="Inga konvent i historiken"
          detail="Arkivera en försäljning för att se den här."
        />
      )}
    </>
  );
}
