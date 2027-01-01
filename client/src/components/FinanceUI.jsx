import { CalendarDays, Pencil, Target } from "lucide-react";
import { Button, Empty, Field, Panel } from "./UI";
import { useTranslation } from "../i18n";
import { dateText, money } from "../utils";
import {
  ALL_EVENTS,
  NO_EVENT,
  financeSummary,
} from "../../../shared/finance.js";

// En gemensam konventfiltrering för ekonomi och statistik.
export function EventFilter({ shop, value, onChange }) {
  const { t: tr, locale } = useTranslation();
  const events = [...shop.events].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Field label={tr("Konventfilter")}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value={ALL_EVENTS}>{tr("Alla konvent och övrigt")}</option>
        <option value={NO_EVENT}>{tr("Utan konvent")}</option>
        {events.map((event) => (
          <option key={event.id} value={event.id}>
            {event.name} · {dateText(event.date, locale)}
          </option>
        ))}
      </select>
    </Field>
  );
}

// Lättviktiga, responsiva staplar. Exakta belopp visas alltid som text.
export function Breakdown({ rows, currency, emptyLabel }) {
  const { t: tr, locale } = useTranslation();
  const max = Math.max(1, ...rows.map((row) => row.amount));
  if (!rows.length)
    return <Empty title={emptyLabel ?? tr("Ingen data ännu")} />;
  return (
    <div className="finance-bars">
      {rows.map((row) => (
        <div className="finance-bar-row" key={row.key}>
          <div className="finance-bar-label">
            <div>
              <strong>{row.label}</strong>
              {row.detail && <small>{row.detail}</small>}
            </div>
            <strong>{money(row.amount, currency, locale)}</strong>
          </div>
          <div className="finance-bar-track" aria-hidden="true">
            <span style={{ width: (row.amount / max) * 100 + "%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EventBudget({ shop, event, onEdit, onSelect }) {
  const { t: tr, locale } = useTranslation();
  const { budget, expenses, budgetRemaining } = financeSummary(shop, event.id);
  const over = budget !== null && budgetRemaining < 0;
  const percent =
    budget === null
      ? 0
      : budget === 0
        ? expenses > 0
          ? 100
          : 0
        : Math.min(100, (expenses / budget) * 100);
  return (
    <section className="event-budget-card">
      <div className="event-budget-head">
        <div>
          {onSelect ? (
            <button className="text-link finance-event-name" onClick={onSelect}>
              {event.name}
            </button>
          ) : (
            <strong>{event.name}</strong>
          )}
          <small>
            <CalendarDays size={14} />
            {dateText(event.date, locale)}
          </small>
        </div>
        <Button
          variant="icon"
          aria-label={tr("Redigera budget") + ": " + event.name}
          onClick={onEdit}
        >
          <Pencil size={17} />
        </Button>
      </div>
      {budget === null ? (
        <div className="budget-no-target">
          <span>{tr("Ingen budget satt")}</span>
          <Button variant="secondary" icon={Target} onClick={onEdit}>
            {tr("Sätt budget")}
          </Button>
        </div>
      ) : (
        <>
          <div className="budget-values">
            <strong>{money(expenses, shop.currency, locale)}</strong>
            <span>
              {tr("av")} {money(budget, shop.currency, locale)}
            </span>
          </div>
          <div
            className={
              "finance-bar-track budget-track " + (over ? "over-budget" : "")
            }
            role="progressbar"
            aria-label={tr("Använd budget")}
            aria-valuenow={Math.round(percent)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: percent + "%" }} />
          </div>
          <small className={over ? "finance-negative" : "muted"}>
            {over ? tr("Över budget med") : tr("Budget kvar")}:{" "}
            {money(Math.abs(budgetRemaining), shop.currency, locale)}
          </small>
        </>
      )}
    </section>
  );
}
