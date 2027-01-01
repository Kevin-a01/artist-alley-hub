import { downloadCsv } from "../exportCsv";
import { useState } from "react";
import {
  BarChart3,
  Coins,
  ShoppingBag,
  CalendarDays,
  Users,
  CreditCard,
  Package,
  Download,
} from "lucide-react";
import { Button, Panel, Field, Stat, ErrorText } from "../components/UI";
import { EventFilter, Breakdown } from "../components/FinanceUI";
import { useTranslation } from "../i18n";
import { money, dayKey, localDate } from "../utils";
import {
  ALL_EVENTS,
  collectSales,
  revenueOf,
  salesBreakdown,
} from "../../../shared/finance.js";

export default function Analytics({ shop }) {
  const { t: tr, locale, language } = useTranslation();
  const [scope, setScope] = useState(ALL_EVENTS);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  // Datum filtreras efter försäljningens registrerade datum (lokal tid), inte arkiveringsdatumet.
  const day = (sale) => dayKey(localDate(sale.date));
  const invalid = from && to && from > to;
  const rows = invalid
    ? []
    : collectSales(shop, scope).filter(
        (sale) => (!from || day(sale) >= from) && (!to || day(sale) <= to),
      );
  const revenue = revenueOf(rows);
  const quantity = rows.reduce((total, row) => total + row.quantity, 0);
  const format = (amount) => money(amount, shop.currency, locale);
  const productLabel = (row) => (row.group ? row.group + " · " : "") + row.name;
  const byProduct = salesBreakdown(
    rows,
    (row) => JSON.stringify([row.group, row.name]),
    productLabel,
  );
  const byMaker = salesBreakdown(rows, (row) => row.maker);
  const byPayment = salesBreakdown(rows, (row) => row.payment);
  const byMonth = salesBreakdown(rows, (row) => day(row).slice(0, 7)).sort(
    (a, b) => a.key.localeCompare(b.key),
  );
  const byConvention = salesBreakdown(
    rows,
    (row) => row.eventId ?? "unassigned",
    (row) =>
      shop.events.find((e) => e.id === row.eventId)?.name ?? tr("Utan konvent"),
  );
  function exportRows() {
    downloadCsv(
      "artist-alley-sales.csv",
      [
        [
          tr("Datum"),
          tr("Produkt"),
          tr("Produktgrupp"),
          "Maker",
          tr("Betalsätt"),
          tr("Konvent"),
          tr("Antal"),
          tr("Styckepris"),
          tr("Belopp"),
          tr("Valuta"),
        ],
        ...rows.map((row) => [
          day(row),
          row.name,
          row.group,
          row.maker,
          row.payment,
          shop.events.find((event) => event.id === row.eventId)?.name ??
            tr("Utan konvent"),
          row.quantity,
          row.priceCents / 100,
          (row.priceCents * row.quantity) / 100,
          shop.currency,
        ]),
      ],
      language,
    );
  }
  const chartRows = (groups) =>
    groups.map((group) => ({
      ...group,
      amount: group.revenue,
      detail: group.quantity + tr(" sålda produkter"),
    }));
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{tr("Statistik")}</h1>
          <p>
            {tr(
              "Se vilka produkter, konvent och betalsätt som står för din försäljning.",
            )}
          </p>
        </div>
        <Button
          variant="secondary"
          icon={Download}
          disabled={!rows.length || invalid}
          onClick={exportRows}
        >
          {tr("Exportera CSV")}
        </Button>
      </div>
      <div className="finance-filter-panel analytics-filters">
        <EventFilter shop={shop} value={scope} onChange={setScope} />
        <Field label={tr("Från datum")}>
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
          />
        </Field>
        <Field label={tr("Till datum")}>
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
          />
        </Field>
        <Button
          variant="secondary"
          onClick={() => {
            setScope(ALL_EVENTS);
            setFrom("");
            setTo("");
          }}
        >
          {tr("Rensa filter")}
        </Button>
      </div>
      {invalid ? (
        <ErrorText message="Startdatum får inte vara efter slutdatum." />
      ) : (
        <>
          <div className="stats-grid workspace-stats finance-stat-grid">
            <Stat
              icon={Coins}
              label={tr("Försäljningsvärde")}
              value={format(revenue)}
              detail={tr("Aktiv och arkiverad försäljning")}
              tone="accent"
            />
            <Stat
              icon={ShoppingBag}
              label={tr("Sålda produkter")}
              value={quantity}
              detail={tr("Totalt antal produkter")}
            />
            <Stat
              icon={BarChart3}
              label={tr("Registrerade försäljningar")}
              value={rows.length}
              detail={tr("Antal försäljningsposter")}
            />
            <Stat
              icon={Coins}
              label={tr("Snitt per försäljningspost")}
              value={format(
                rows.length ? Math.round(revenue / rows.length) : 0,
              )}
              detail={tr("Inte per kund eller order")}
            />
          </div>
          <Panel title={tr("Försäljning per månad")} icon={CalendarDays}>
            <Breakdown
              currency={shop.currency}
              rows={chartRows(byMonth).map((group) => ({
                ...group,
                label: new Intl.DateTimeFormat(locale, {
                  month: "long",
                  year: "numeric",
                }).format(localDate(group.key + "-01")),
              }))}
            />
          </Panel>
          <div className="dashboard-grid finance-content-grid">
            <Panel title={tr("Bästsäljande produkter")} icon={Package}>
              <Breakdown
                currency={shop.currency}
                rows={chartRows(byProduct.slice(0, 10))}
                emptyLabel={tr("Inga försäljningar")}
              />
              {byProduct.length > 10 && (
                <p className="muted">
                  {tr("Visar de tio produkterna med högst försäljningsvärde.")}
                </p>
              )}
            </Panel>
            <Panel title={tr("Försäljning per konvent")} icon={CalendarDays}>
              <Breakdown
                currency={shop.currency}
                rows={chartRows(byConvention)}
              />
            </Panel>
            <Panel title={tr("Fördelning per maker")} icon={Users}>
              <Breakdown currency={shop.currency} rows={chartRows(byMaker)} />
            </Panel>
            <Panel title={tr("Betalningsöversikt")} icon={CreditCard}>
              <Breakdown currency={shop.currency} rows={chartRows(byPayment)} />
            </Panel>
          </div>
          <p className="finance-disclaimer">
            {tr(
              "Statistiken visar registrerade försäljningar, inte vinst eller commissions. Arkiverad försäljning räknas bara en gång.",
            )}
          </p>
        </>
      )}
    </>
  );
}
