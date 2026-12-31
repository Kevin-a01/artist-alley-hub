import { useTranslation } from "../i18n";
import { useState } from "react";
import {
  ClipboardPenLine,
  Plus,
  Archive,
  Pencil,
  Trash2,
  Coins,
  CheckCircle2,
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
  Stat,
} from "../components/UI";
import { money, nameOf, parsePrice } from "../utils";
const statusNames = {
  new: "Ny",
  working: "Pågår",
  done: "Klar",
  archived: "Arkiverad",
};
function CommissionForm({ shop, item, onClose, mutate }) {
  const { t: tr } = useTranslation();
  const [values, setValues] = useState({
    name: item?.name || "",
    details: item?.details || "",
    price: item ? String(item.priceCents / 100) : "",
    makerId: item?.makerId || "",
  });
  const change = (k, v) => setValues((s) => ({ ...s, [k]: v }));
  const form = useFormSubmit(onClose, (body) =>
    mutate(
      "/commissions" + (item ? "/" + item.id : ""),
      item ? "PATCH" : "POST",
      body,
    ),
  );
  return (
    <Modal
      title={item ? tr("Redigera commission") : tr("Ny commission")}
      onClose={onClose}
    >
      <form
        className="stack"
        onSubmit={(e) =>
          form.submit(e, () => ({
            ...values,
            priceCents: parsePrice(values.price),
          }))
        }
      >
        <Field label={tr("Beställning")}>
          <input
            required
            value={values.name}
            onChange={(e) => change("name", e.target.value)}
          />
        </Field>
        <Field label={tr("Beskrivning")}>
          <textarea
            value={values.details}
            rows={4}
            onChange={(e) => change("details", e.target.value)}
          />
        </Field>
        <div className="form-grid">
          <Field label={tr("Pris (") + shop.currency + ")"}>
            <input
              required
              inputMode="decimal"
              value={values.price}
              onChange={(e) => change("price", e.target.value)}
            />
          </Field>
          <Field label="Maker">
            <SelectOptions
              options={shop.makers}
              blank={tr("Ingen tilldelning")}
              value={values.makerId}
              onChange={(e) => change("makerId", e.target.value)}
            />
          </Field>
        </div>
        <ErrorText message={form.error} />
        <FormActions onClose={onClose} busy={form.busy} />
      </form>
    </Modal>
  );
}
export default function Commissions({ shop, mutate }) {
  const { t: tr, locale } = useTranslation();
  const [tab, setTab] = useState("active"),
    [editing, setEditing] = useState(null);
  const active = shop.commissions.filter((c) => c.status !== "archived"),
    archived = shop.commissions.filter((c) => c.status === "archived"),
    items = tab === "active" ? active : archived;
  const status = (c, status) =>
    mutate("/commissions/" + c.id, "PATCH", { status }).catch(() => {});
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Commissions</h1>
          <p>
            {tr(
              "Håll koll på specialbeställningar från idé till färdig produkt.",
            )}
          </p>
        </div>
        <Button icon={Plus} onClick={() => setEditing({})}>
          {tr("Ny commission")}
        </Button>
      </div>
      <div className="stats-grid three">
        <Stat
          icon={ClipboardPenLine}
          label={tr("Aktiva beställningar")}
          value={active.length}
          detail={tr("Ej arkiverade")}
        />
        <Stat
          icon={CheckCircle2}
          label={tr("Klara")}
          value={active.filter((c) => c.status === "done").length}
          detail={tr("Redo att arkiveras")}
        />
        <Stat
          icon={Coins}
          label={tr("Beställningsvärde")}
          value={money(
            active.reduce((s, c) => s + c.priceCents, 0),
            shop.currency,
            locale,
          )}
          detail={tr("Aktiva commissions")}
          tone="accent"
        />
      </div>
      <div className="tabs">
        <button
          className={tab === "active" ? "selected" : ""}
          onClick={() => setTab("active")}
        >
          {tr("Aktiva (")}
          {active.length})
        </button>
        <button
          className={tab === "archive" ? "selected" : ""}
          onClick={() => setTab("archive")}
        >
          {tr("Arkiverade (")}
          {archived.length})
        </button>
      </div>
      <div className="commission-grid">
        {items.map((c) => (
          <Panel key={c.id} className="commission-card">
            <div className="product-title">
              <span className={"status-pill " + c.status}>
                {tr(statusNames[c.status])}
              </span>
              <div className="inline-actions">
                {tab === "active" && (
                  <Button
                    variant="icon"
                    aria-label={tr("Redigera ") + c.name}
                    onClick={() => setEditing({ item: c })}
                  >
                    <Pencil size={16} />
                  </Button>
                )}
                <Button
                  variant="icon"
                  aria-label={tr("Ta bort ") + c.name}
                  onClick={() => {
                    if (window.confirm(tr("Ta bort beställningen?")))
                      mutate("/commissions/" + c.id, "DELETE").catch(() => {});
                  }}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </div>
            <h3>{c.name}</h3>
            <p>{c.details || tr("Ingen beskrivning")}</p>
            <div className="commission-price">
              <strong>{money(c.priceCents, shop.currency, locale)}</strong>
              <span className="chip">{nameOf(shop.makers, c.makerId)}</span>
            </div>
            {tab === "active" && (
              <>
                <select
                  aria-label={tr("Status för ") + c.name}
                  value={c.status}
                  onChange={(e) => status(c, e.target.value)}
                >
                  {["new", "working", "done"].map((k) => (
                    <option key={k} value={k}>
                      {tr(statusNames[k])}
                    </option>
                  ))}
                </select>
                {c.status === "done" && (
                  <Button
                    variant="secondary"
                    icon={Archive}
                    onClick={() => status(c, "archived")}
                  >
                    {tr("Arkivera beställning")}
                  </Button>
                )}
              </>
            )}
          </Panel>
        ))}
      </div>
      {!items.length && (
        <Empty icon={ClipboardPenLine} title={tr("Inga beställningar")} />
      )}
      {editing && (
        <CommissionForm
          shop={shop}
          item={editing.item}
          onClose={() => setEditing(null)}
          mutate={mutate}
        />
      )}
    </>
  );
}
