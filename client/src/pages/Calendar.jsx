import { useTranslation } from "../i18n";
import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  Trash2,
  MapPin,
  Pencil,
} from "lucide-react";
import {
  Button,
  Panel,
  Empty,
  Field,
  SelectOptions,
  Modal,
  FormActions,
  ErrorText,
  useFormSubmit,
} from "../components/UI";
import { today, dayKey, localDate, dateText, nameOf, money } from "../utils";
function AddForm({ shop, mode, day, item, onClose, onSaved, mutate }) {
  const { t: tr } = useTranslation();
  const [values, setValues] = useState({
    name: item?.name ?? "",
    date: item?.date ?? day,
    location: item?.location ?? "",
    description: item?.description ?? "",
    makerId: "",
  });
  const change = (key, value) => setValues((v) => ({ ...v, [key]: value }));
  const form = useFormSubmit(
    () => {
      onSaved?.(values.date);
      onClose();
    },
    (body) =>
      mutate(
        item ? "/events/" + item.id : mode === "event" ? "/events" : "/tasks",
        item ? "PATCH" : "POST",
        body,
      ),
  );
  return (
    <Modal
      title={
        item
          ? tr("Redigera event")
          : mode === "event"
            ? tr("Nytt event")
            : tr("Ny uppgift")
      }
      onClose={onClose}
    >
      <form className="stack" onSubmit={(e) => form.submit(e, values)}>
        <Field label={tr("Namn")}>
          <input
            required
            value={values.name}
            onChange={(e) => change("name", e.target.value)}
          />
        </Field>
        <Field label={tr("Datum")}>
          <input
            type="date"
            required
            value={values.date}
            onChange={(e) => change("date", e.target.value)}
          />
        </Field>
        {mode === "event" ? (
          <>
            <Field label={tr("Plats")}>
              <input
                value={values.location}
                onChange={(e) => change("location", e.target.value)}
              />
            </Field>
            <Field label={tr("Beskrivning")}>
              <textarea
                rows={3}
                value={values.description}
                onChange={(e) => change("description", e.target.value)}
              />
            </Field>
          </>
        ) : (
          <Field label={tr("Tilldela maker")}>
            <SelectOptions
              options={shop.makers}
              blank={tr("Ingen tilldelning")}
              value={values.makerId}
              onChange={(e) => change("makerId", e.target.value)}
            />
          </Field>
        )}
        <ErrorText message={form.error} />
        <FormActions busy={form.busy} onClose={onClose} />
      </form>
    </Modal>
  );
}
export default function Calendar({ shop, mutate, navigate }) {
  const { t: tr, locale } = useTranslation();
  const [selected, setSelected] = useState(today),
    [month, setMonth] = useState(() => today().slice(0, 7)),
    [mode, setMode] = useState(""),
    [editingEvent, setEditingEvent] = useState(null);
  const first = localDate(month + "-01"),
    [y, m] = month.split("-").map(Number),
    offset = (first.getDay() + 6) % 7,
    count = new Date(y, m, 0).getDate();
  const cells = Array.from(
    { length: Math.ceil((offset + count) / 7) * 7 },
    (_, i) => new Date(y, m - 1, i - offset + 1),
  );
  const move = (delta) =>
    setMonth(dayKey(new Date(y, m - 1 + delta, 1)).slice(0, 7));
  const choose = (day) => {
    setSelected(day);
    setMonth(day.slice(0, 7));
  };
  const events = shop.events.filter((e) => e.date === selected),
    tasks = shop.tasks.filter((t) => t.date === selected);
  const remove = (path) => {
    if (window.confirm(tr("Ta bort posten?")))
      mutate(path, "DELETE").catch(() => {});
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{tr("Kalender")}</h1>
          <p>{tr("Planera konvent och checklistor inför nästa event.")}</p>
        </div>
        <Button icon={Plus} onClick={() => setMode("event")}>
          {tr("Nytt event")}
        </Button>
      </div>
      <div className="calendar-layout">
        <Panel className="calendar-panel">
          <div className="calendar-header">
            <h2>
              <CalendarDays size={21} />
              {new Intl.DateTimeFormat(locale, {
                month: "long",
                year: "numeric",
              }).format(first)}
            </h2>
            <div className="calendar-nav">
              <Button
                variant="icon"
                aria-label={tr("Föregående månad")}
                onClick={() => move(-1)}
              >
                <ChevronLeft />
              </Button>
              <Button variant="secondary" onClick={() => choose(today())}>
                {tr("Idag")}
              </Button>
              <Button
                variant="icon"
                aria-label={tr("Nästa månad")}
                onClick={() => move(1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
          <div className="calendar-grid">
            {[
              tr("Mån"),
              tr("Tis"),
              tr("Ons"),
              tr("Tor"),
              tr("Fre"),
              tr("Lör"),
              tr("Sön"),
            ].map((d) => (
              <span className="weekday" key={d}>
                {d}
              </span>
            ))}
            {cells.map((d) => {
              const key = dayKey(d),
                e = shop.events.filter((e) => e.date === key),
                t = shop.tasks.filter((t) => t.date === key && !t.done);
              return (
                <button
                  key={key}
                  aria-label={dateText(key, locale)}
                  aria-pressed={key === selected}
                  className={
                    "calendar-day " +
                    (key === selected ? "selected " : "") +
                    (key === today() ? "today " : "") +
                    (key.startsWith(month) ? "" : "outside")
                  }
                  onClick={() => choose(key)}
                >
                  <strong>{d.getDate()}</strong>
                  {e.slice(0, 2).map((item) => (
                    <span key={item.id} className="calendar-event">
                      {item.name}
                    </span>
                  ))}
                  {t.length > 0 && (
                    <small>
                      {t.length}
                      {tr(" uppg.")}
                    </small>
                  )}
                  {e.length > 2 && <small>+{e.length - 2}</small>}
                </button>
              );
            })}
          </div>
        </Panel>
        <div className="stack">
          <Panel
            title={dateText(selected, locale)}
            icon={CalendarDays}
            action={
              <Button
                variant="icon"
                aria-label={tr("Nytt event för dagen")}
                onClick={() => setMode("event")}
              >
                <Plus size={19} />
              </Button>
            }
          >
            {events.length ? (
              events.map((e) => (
                <div className="event-detail" key={e.id}>
                  <div>
                    <strong>{e.name}</strong>
                    {e.location && (
                      <small>
                        <MapPin size={14} />
                        {e.location}
                      </small>
                    )}
                    {e.description && <p>{e.description}</p>}
                    {shop.modules.expenses && (
                      <button
                        className="text-link"
                        onClick={() => navigate("expenses")}
                      >
                        {tr("Budget")}:{" "}
                        {e.budgetCents == null
                          ? tr("Ingen budget satt")
                          : money(e.budgetCents, shop.currency, locale)}
                      </button>
                    )}
                  </div>
                  <div className="inline-actions">
                    <Button
                      variant="icon"
                      aria-label={tr("Redigera ") + e.name}
                      onClick={() => {
                        setEditingEvent(e);
                        setMode("event");
                      }}
                    >
                      <Pencil size={16} />
                    </Button>
                    <Button
                      variant="icon"
                      aria-label={tr("Ta bort ") + e.name}
                      onClick={() => remove("/events/" + e.id)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <Empty icon={CalendarDays} title={tr("Inga event")} />
            )}
          </Panel>
          <Panel
            title={tr("Checklista")}
            icon={CheckCircle2}
            action={
              <Button
                variant="icon"
                aria-label={tr("Ny uppgift")}
                onClick={() => setMode("task")}
              >
                <Plus size={19} />
              </Button>
            }
          >
            {tasks.length ? (
              <ul className="check-list">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() =>
                          mutate("/tasks/" + t.id, "PATCH", {
                            done: !t.done,
                          }).catch(() => {})
                        }
                      />
                      <span className={t.done ? "completed" : ""}>
                        {t.name}
                        <small>{nameOf(shop.makers, t.makerId)}</small>
                      </span>
                    </label>
                    <Button
                      variant="icon"
                      aria-label={tr("Ta bort ") + t.name}
                      onClick={() => remove("/tasks/" + t.id)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={CheckCircle2} title={tr("Inga uppgifter")} />
            )}
            <Button
              variant="secondary"
              icon={Plus}
              className="full"
              onClick={() => setMode("task")}
            >
              {tr("Lägg till uppgift")}
            </Button>
          </Panel>
        </div>
      </div>
      <Panel title={tr("Kommande event")} icon={CalendarDays}>
        <div className="upcoming-grid">
          {shop.events
            .filter((e) => e.date >= today())
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((e) => (
              <button
                key={e.id}
                className="upcoming-item"
                onClick={() => choose(e.date)}
              >
                <div className="date-box">
                  <strong>{e.date.slice(-2)}</strong>
                  <small>
                    {new Intl.DateTimeFormat(locale, {
                      month: "short",
                    }).format(localDate(e.date))}
                  </small>
                </div>
                <div>
                  <strong>{e.name}</strong>
                  <small>{e.location || dateText(e.date, locale)}</small>
                </div>
              </button>
            ))}
          {!shop.events.some((e) => e.date >= today()) && (
            <Empty title={tr("Inga kommande event")} />
          )}
        </div>
      </Panel>
      {mode && (
        <AddForm
          shop={shop}
          mode={mode}
          day={selected}
          mutate={mutate}
          item={editingEvent}
          onSaved={choose}
          onClose={() => {
            setMode("");
            setEditingEvent(null);
          }}
        />
      )}
    </>
  );
}
