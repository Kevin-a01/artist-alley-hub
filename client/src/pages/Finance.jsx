import { downloadCsv } from "../exportCsv";
import { useState } from "react";
import {
  Wallet,
  Receipt,
  Coins,
  CalendarDays,
  Target,
  Plus,
  Pencil,
  Trash2,
  Search,
  Download,
} from "lucide-react";
import {
  Button,
  Panel,
  Empty,
  Field,
  Stat,
  Modal,
  FormActions,
  ErrorText,
  useFormSubmit,
} from "../components/UI";
import { EventFilter, Breakdown, EventBudget } from "../components/FinanceUI";
import { useTranslation } from "../i18n";
import { money, dateText, today, parsePrice } from "../utils";
import {
  ALL_EVENTS,
  NO_EVENT,
  expenseCategories,
  collectExpenses,
  financeSummary,
  expensesByCategory,
} from "../../../shared/finance.js";

function ExpenseForm({ shop, item, scope, mutate, onClose }) {
  const { t: tr, locale } = useTranslation();
  const [values, setValues] = useState({
    name: item?.name ?? "",
    category: item?.category ?? "table",
    amount: item ? String(item.amountCents / 100) : "",
    date: item?.date ?? today(),
    eventId:
      item?.eventId ??
      (shop.events.some((event) => event.id === scope) ? scope : ""),
    note: item?.note ?? "",
  });
  const update = (key, value) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  const form = useFormSubmit(onClose, (body) =>
    mutate(
      "/expenses" + (item ? "/" + item.id : ""),
      item ? "PATCH" : "POST",
      body,
    ),
  );
  return (
    <Modal title={tr(item ? "Redigera utgift" : "Ny utgift")} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) =>
          form.submit(e, () => {
            const amountCents = parsePrice(values.amount);
            if (!amountCents)
              throw new Error("Beloppet måste vara större än noll.");
            return { ...values, amountCents, eventId: values.eventId || null };
          })
        }
      >
        <Field label={tr("Utgift")}>
          <input
            required
            maxLength={120}
            value={values.name}
            onChange={(e) => update("name", e.target.value)}
            placeholder={tr("T.ex. bordshyra")}
          />
        </Field>
        <div className="form-grid">
          <Field label={tr("Kategori")}>
            <select
              value={values.category}
              onChange={(e) => update("category", e.target.value)}
            >
              {expenseCategories.map(([id, label]) => (
                <option key={id} value={id}>
                  {tr(label)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tr("Belopp") + " (" + shop.currency + ")"}>
            <input
              required
              inputMode="decimal"
              value={values.amount}
              onChange={(e) => update("amount", e.target.value)}
              placeholder="0.00"
            />
          </Field>
        </div>
        <div className="form-grid">
          <Field label={tr("Datum")}>
            <input
              required
              type="date"
              value={values.date}
              onChange={(e) => update("date", e.target.value)}
            />
          </Field>
          <Field label={tr("Koppla till konvent")}>
            <select
              value={values.eventId}
              onChange={(e) => update("eventId", e.target.value)}
            >
              <option value="">{tr("Utan konvent")}</option>
              {shop.events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name} · {dateText(event.date, locale)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label={tr("Anteckning (valfritt)")}>
          <textarea
            maxLength={500}
            rows={3}
            value={values.note}
            onChange={(e) => update("note", e.target.value)}
          />
        </Field>
        <ErrorText message={form.error} />
        <FormActions
          busy={form.busy}
          onClose={onClose}
          label={tr("Spara utgift")}
        />
      </form>
    </Modal>
  );
}

function BudgetForm({ shop, event, mutate, onClose }) {
  const { t: tr } = useTranslation();
  const [value, setValue] = useState(
    event.budgetCents == null ? "" : String(event.budgetCents / 100),
  );
  const form = useFormSubmit(onClose, (body) =>
    mutate("/budgets/" + event.id, "PATCH", body),
  );
  return (
    <Modal title={tr("Konventbudget")} subtitle={event.name} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(e) =>
          form.submit(e, () => ({
            budgetCents: value.trim() === "" ? null : parsePrice(value),
          }))
        }
      >
        <Field
          label={tr("Budget") + " (" + shop.currency + ")"}
          hint={tr(
            "Lämna tomt för att rensa budgeten. Noll är också en giltig budget.",
          )}
        >
          <input
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={tr("Ingen budget satt")}
          />
        </Field>
        <ErrorText message={form.error} />
        <FormActions
          busy={form.busy}
          onClose={onClose}
          label={tr("Spara budget")}
        />
      </form>
    </Modal>
  );
}

export default function Finance({ shop, mutate, navigate }) {
  const { t: tr, locale, language } = useTranslation();
  const [scope, setScope] = useState(ALL_EVENTS);
  const [editing, setEditing] = useState(null);
  const [budgetEventId, setBudgetEventId] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const finance = financeSummary(shop, scope);
  const expenses = collectExpenses(shop, scope);
  const event = shop.events.find((event) => event.id === scope);
  const budgetEvent = shop.events.find((event) => event.id === budgetEventId);
  const displayedEvents = event
    ? [event]
    : [...shop.events].sort((a, b) => b.date.localeCompare(a.date));
  const categoryLabel = (key) =>
    tr(expenseCategories.find(([id]) => id === key)?.[1] ?? "Övrigt");
  const rows = [...expenses]
    .filter(
      (item) =>
        (!category || item.category === category) &&
        (item.name + " " + item.note + " " + categoryLabel(item.category))
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  const format = (value) => money(value, shop.currency, locale);
  function exportRows() {
    downloadCsv(
      "artist-alley-expenses.csv",
      [
        [
          tr("Utgift"),
          tr("Kategori"),
          tr("Konvent"),
          tr("Datum"),
          tr("Belopp"),
          tr("Valuta"),
          tr("Anteckning"),
        ],
        ...rows.map((item) => [
          item.name,
          categoryLabel(item.category),
          shop.events.find((event) => event.id === item.eventId)?.name ??
            tr("Utan konvent"),
          item.date,
          item.amountCents / 100,
          shop.currency,
          item.note,
        ]),
      ],
      language,
    );
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{tr("Ekonomi")}</h1>
          <p>
            {tr(
              "Planera konventbudgetar och håll koll på dina faktiska utgifter.",
            )}
          </p>
        </div>
        <Button icon={Plus} onClick={() => setEditing({})}>
          {tr("Ny utgift")}
        </Button>
      </div>
      <div className="finance-filter-panel">
        <EventFilter shop={shop} value={scope} onChange={setScope} />
      </div>
      <div className="stats-grid three finance-stat-grid">
        <Stat
          icon={Coins}
          label={tr("Försäljningsvärde")}
          value={format(finance.revenue)}
          detail={tr("Aktiv och arkiverad försäljning")}
        />
        <Stat
          icon={Receipt}
          label={tr("Registrerade utgifter")}
          value={format(finance.expenses)}
          detail={expenses.length + tr(" utgifter")}
        />
        <Stat
          icon={Wallet}
          label={tr("Resultat efter utgifter")}
          value={format(finance.result)}
          tone={finance.result < 0 ? "finance-negative-stat" : "accent"}
          detail={tr("Försäljningsvärde minus registrerade utgifter")}
        />
      </div>
      <p className="finance-disclaimer">
        {tr(
          "Resultatet är en enkel summering av registrerade försäljningar och utgifter, inte bokförd vinst. Moms, skatt och oregistrerade kostnader är inte automatiskt beräknade. Commissions ingår inte.",
        )}
      </p>
      <div className="dashboard-grid finance-content-grid">
        <Panel
          title={tr("Konventbudgetar")}
          icon={Target}
          action={
            scope !== ALL_EVENTS && (
              <Button variant="secondary" onClick={() => setScope(ALL_EVENTS)}>
                {tr("Visa alla")}
              </Button>
            )
          }
        >
          {scope === NO_EVENT ? (
            <Empty
              icon={CalendarDays}
              title={tr("Budgetar hör till konvent")}
              detail={tr(
                "Välj ett konvent för att jämföra budget och utgifter.",
              )}
            />
          ) : displayedEvents.length ? (
            <div className="event-budget-list">
              {displayedEvents.map((e) => (
                <EventBudget
                  key={e.id}
                  shop={shop}
                  event={e}
                  onEdit={() => setBudgetEventId(e.id)}
                  onSelect={!event ? () => setScope(e.id) : undefined}
                />
              ))}
            </div>
          ) : (
            <Empty
              icon={CalendarDays}
              title={tr("Inga konvent ännu")}
              detail={tr(
                "Skapa ett event i kalendern för att lägga till en budget.",
              )}
              action={
                shop.modules.calendar && (
                  <Button
                    variant="secondary"
                    onClick={() => navigate("calendar")}
                  >
                    {tr("Kalender")}
                  </Button>
                )
              }
            />
          )}
        </Panel>
        <Panel title={tr("Utgifter per kategori")} icon={Receipt}>
          <Breakdown
            currency={shop.currency}
            rows={expensesByCategory(expenses).map((group) => ({
              ...group,
              label: tr(group.label),
            }))}
            emptyLabel={tr("Inga registrerade utgifter")}
          />
        </Panel>
      </div>
      <Panel
        title={tr("Utgifter")}
        icon={Wallet}
        action={
          <Button
            variant="secondary"
            icon={Download}
            disabled={!rows.length}
            onClick={exportRows}
          >
            {tr("Exportera CSV")}
          </Button>
        }
      >
        <div className="filter-bar finance-expense-filters">
          <label className="search">
            <Search size={18} />
            <input
              aria-label={tr("Sök utgift")}
              placeholder={tr("Sök utgift")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label={tr("Kategori")}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">{tr("Alla kategorier")}</option>
            {expenseCategories.map(([id, label]) => (
              <option key={id} value={id}>
                {tr(label)}
              </option>
            ))}
          </select>
        </div>
        {rows.length ? (
          <div className="table-scroll">
            <table className="expense-table">
              <thead>
                <tr>
                  <th>{tr("Utgift")}</th>
                  <th>{tr("Kategori")}</th>
                  <th>{tr("Konvent")}</th>
                  <th>{tr("Datum")}</th>
                  <th>{tr("Belopp")}</th>
                  <th>
                    <span className="sr-only">{tr("Åtgärd")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      {item.note && <small>{item.note}</small>}
                    </td>
                    <td>
                      <span className="chip">
                        {categoryLabel(item.category)}
                      </span>
                    </td>
                    <td>
                      {shop.events.find((e) => e.id === item.eventId)?.name ??
                        tr("Utan konvent")}
                    </td>
                    <td className="nowrap">{dateText(item.date, locale)}</td>
                    <td className="nowrap">
                      <strong>{format(item.amountCents)}</strong>
                    </td>
                    <td>
                      <div className="inline-actions">
                        <Button
                          variant="icon"
                          aria-label={tr("Redigera ") + item.name}
                          onClick={() => setEditing({ item })}
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button
                          variant="icon"
                          aria-label={tr("Ta bort ") + item.name}
                          onClick={() => {
                            if (window.confirm(tr("Ta bort utgiften?")))
                              mutate("/expenses/" + item.id, "DELETE").catch(
                                () => {},
                              );
                          }}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            icon={Receipt}
            title={tr("Inga utgifter hittades")}
            detail={tr("Registrera en utgift eller ändra filtret.")}
          />
        )}
      </Panel>
      {editing && (
        <ExpenseForm
          shop={shop}
          item={editing.item}
          scope={scope}
          mutate={mutate}
          onClose={() => setEditing(null)}
        />
      )}
      {budgetEvent && (
        <BudgetForm
          shop={shop}
          event={budgetEvent}
          mutate={mutate}
          onClose={() => setBudgetEventId("")}
        />
      )}
    </>
  );
}
