import { moduleEnabled } from "../../../shared/workspace.js";
import { useState } from "react";
import {
  ShoppingBag,
  Package,
  Plus,
  Archive,
  Search,
  Trash2,
  CreditCard,
  Coins,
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
  ProductImage,
  Stat,
} from "../components/UI";
import {
  money,
  salesValue,
  parsePrice,
  parseCount,
  today,
  nameOf,
} from "../utils";

export function SalesTable({ rows, currency, onDelete }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Produkt</th>
            <th>Maker</th>
            <th>Betalsätt</th>
            <th>Antal</th>
            <th>Belopp</th>
            {onDelete && (
              <th>
                <span className="sr-only">Åtgärd</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id}>
              <td>
                <strong>{s.name}</strong>
                {s.group && <small>{s.group}</small>}
              </td>
              <td>{s.maker}</td>
              <td>
                <span className="chip">{s.payment}</span>
              </td>
              <td>{s.quantity}</td>
              <td className="nowrap">
                {money(s.priceCents * s.quantity, currency)}
              </td>
              {onDelete && (
                <td>
                  <Button
                    variant="icon"
                    aria-label={"Ångra " + s.name}
                    onClick={() => onDelete(s)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Picker({ shop, onPick, onClose }) {
  const [search, setSearch] = useState("");
  const items = shop.inventory.filter(
    (p) =>
      p.quantity > 0 &&
      (p.name + " " + p.group).toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <Modal
      title="Välj från Inventory"
      subtitle="Välj en produkt för att fylla i försäljningen."
      wide
      onClose={onClose}
    >
      <label className="search">
        <Search size={18} />
        <input
          placeholder="Sök produkt eller grupp"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="picker-grid">
        {items.map((p) => (
          <button className="pick-card" key={p.id} onClick={() => onPick(p)}>
            <ProductImage
              product={p}
              category={nameOf(shop.categories, p.categoryId)}
            />
            <div>
              {p.group && <small>{p.group}</small>}
              <strong>{p.name}</strong>
              <span>{money(p.priceCents, shop.currency)}</span>
              <small>{p.quantity} i lager</small>
            </div>
          </button>
        ))}
      </div>
      {!items.length && <Empty title="Inga produkter i lager" />}
    </Modal>
  );
}
function ArchiveForm({ shop, mutate, onClose }) {
  const [name, setName] = useState(
      shop.events.find((e) => e.id === shop.activeEventId)?.name || "",
    ),
    [date, setDate] = useState(today());
  const form = useFormSubmit(onClose, (body) =>
    mutate("/archives", "POST", body),
  );
  return (
    <Modal
      title="Arkivera försäljning"
      subtitle="Flyttar aktiva försäljningar till historiken. Lagersaldot ändras inte igen."
      onClose={onClose}
    >
      <form className="stack" onSubmit={(e) => form.submit(e, { name, date })}>
        <Field label="Konvent eller tillfälle">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Field>
        <Field label="Datum">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </Field>
        <div className="notice">
          {shop.sales.length} försäljningar ·{" "}
          {money(salesValue(shop.sales), shop.currency)}
        </div>
        <ErrorText message={form.error} />
        <FormActions busy={form.busy} onClose={onClose} label="Arkivera" />
      </form>
    </Modal>
  );
}
export default function Sales({ shop, mutate }) {
  const initial = () => ({
    name: "",
    price: "",
    quantity: "1",
    makerId: shop.makers[0]?.id || "",
    paymentId: shop.payments[0]?.id || "",
    inventoryId: null,
  });
  const [values, setValues] = useState(initial),
    [picker, setPicker] = useState(false),
    [archive, setArchive] = useState(false),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1);
  const update = (key, value) => setValues((v) => ({ ...v, [key]: value }));
  const form = useFormSubmit(
    () =>
      setValues((v) => ({
        ...initial(),
        makerId: v.makerId,
        paymentId: v.paymentId,
      })),
    (body) => mutate("/sales", "POST", body),
  );
  const selected = shop.inventory.find((p) => p.id === values.inventoryId),
    rows = shop.sales.filter((s) =>
      (s.name + " " + s.group + " " + s.maker + " " + s.payment)
        .toLowerCase()
        .includes(search.toLowerCase()),
    ),
    pages = Math.max(1, Math.ceil(rows.length / 12)),
    current = Math.min(page, pages);
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Försäljning</h1>
          <p>
            Registrera köp och arkivera när ni är klara.
            {!moduleEnabled(shop, "history") &&
              " Aktivera Historik för att visa arkiverade köp."}
          </p>
        </div>
        <Button
          variant="secondary"
          icon={Archive}
          disabled={!shop.sales.length}
          onClick={() => setArchive(true)}
        >
          Arkivera försäljning
        </Button>
      </div>
      <div className="stats-grid three">
        <Stat
          icon={Coins}
          label="Aktiv försäljning"
          value={money(salesValue(shop.sales), shop.currency)}
          detail="Ej arkiverat"
          tone="accent"
        />
        <Stat
          icon={ShoppingBag}
          label="Sålda produkter"
          value={shop.sales.reduce((s, p) => s + p.quantity, 0) + " st"}
          detail={shop.sales.length + " registreringar"}
        />
        <Stat
          icon={CreditCard}
          label="Betalsätt"
          value={shop.payments.length}
          detail="Anpassas i inställningar"
        />
      </div>
      <div className="sales-grid">
        <Panel title="Ny försäljning" icon={ShoppingBag}>
          <form
            className="stack"
            onSubmit={(e) =>
              form.submit(e, () => ({
                ...values,
                priceCents: parsePrice(values.price),
                quantity: parseCount(values.quantity, 1),
              }))
            }
          >
            {moduleEnabled(shop, "calendar") && (
              <Field label="Aktivt konvent">
                <SelectOptions
                  options={shop.events}
                  blank="Inget aktivt konvent"
                  value={shop.activeEventId || ""}
                  disabled={!!shop.sales.length}
                  onChange={(e) =>
                    mutate("/active-event", "PATCH", {
                      eventId: e.target.value,
                    }).catch(() => {})
                  }
                />
              </Field>
            )}
            {moduleEnabled(shop, "inventory") && (
              <Button
                variant="secondary"
                icon={Package}
                className="full"
                onClick={() => setPicker(true)}
              >
                Välj från Inventory
              </Button>
            )}
            {selected && (
              <div className="selected-product">
                <ProductImage
                  small
                  product={selected}
                  category={nameOf(shop.categories, selected.categoryId)}
                />
                <div>
                  <strong>
                    {selected.group ? selected.group + " · " : ""}
                    {selected.name}
                  </strong>
                  <small>{selected.quantity} st kvar i lager</small>
                </div>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => update("inventoryId", null)}
                >
                  Byt till fritext
                </button>
              </div>
            )}
            <Field label="Produktnamn">
              <input
                required
                value={values.name}
                readOnly={!!selected}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Skriv produktnamn"
              />
            </Field>
            <div className="form-grid">
              <Field label={"Pris (" + shop.currency + ")"}>
                <input
                  required
                  inputMode="decimal"
                  value={values.price}
                  onChange={(e) => update("price", e.target.value)}
                />
              </Field>
              <Field label="Antal">
                <input
                  required
                  type="number"
                  min={1}
                  max={selected?.quantity}
                  value={values.quantity}
                  onChange={(e) => update("quantity", e.target.value)}
                />
              </Field>
            </div>
            <Field label="Maker">
              <SelectOptions
                options={shop.makers}
                required
                value={values.makerId}
                onChange={(e) => update("makerId", e.target.value)}
              />
            </Field>
            <Field label="Betalsätt">
              <div className="options-row">
                {shop.payments.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={
                      "option " + (values.paymentId === p.id ? "chosen" : "")
                    }
                    onClick={() => update("paymentId", p.id)}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </Field>
            <ErrorText message={form.error} />
            <Button type="submit" disabled={form.busy} icon={Plus}>
              Registrera försäljning
            </Button>
          </form>
        </Panel>
        <div className="stack">
          <Panel title="Sålda produkter" icon={ShoppingBag}>
            <label className="search">
              <Search size={17} />
              <input
                aria-label="Sök försäljning"
                placeholder="Sök försäljning"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            {rows.length ? (
              <>
                <SalesTable
                  rows={rows.slice((current - 1) * 12, current * 12)}
                  currency={shop.currency}
                  onDelete={(s) => {
                    if (
                      window.confirm(
                        "Ångra försäljningen och återställ eventuellt lagersaldo?",
                      )
                    )
                      mutate("/sales/" + s.id, "DELETE").catch(() => {});
                  }}
                />
                <div className="pagination">
                  <Button
                    variant="secondary"
                    disabled={current === 1}
                    onClick={() => setPage(current - 1)}
                  >
                    Föregående
                  </Button>
                  <span>
                    {current} / {pages}
                  </span>
                  <Button
                    variant="secondary"
                    disabled={current === pages}
                    onClick={() => setPage(current + 1)}
                  >
                    Nästa
                  </Button>
                </div>
              </>
            ) : (
              <Empty
                icon={ShoppingBag}
                title="Inga försäljningar"
                detail="Registrera en produkt från formuläret."
              />
            )}
          </Panel>
          <Panel title="Betalningsöversikt" icon={CreditCard}>
            <div className="payment-list">
              {[
                ...new Set([
                  ...shop.payments.map((p) => p.name),
                  ...shop.sales.map((s) => s.payment),
                ]),
              ].map((name) => (
                <div key={name}>
                  <span>{name}</span>
                  <strong>
                    {money(
                      salesValue(shop.sales.filter((s) => s.payment === name)),
                      shop.currency,
                    )}
                  </strong>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
      {picker && (
        <Picker
          shop={shop}
          onClose={() => setPicker(false)}
          onPick={(p) => {
            setValues((v) => ({
              ...v,
              name: p.name,
              price: String(p.priceCents / 100),
              quantity: "1",
              makerId: p.makerId || v.makerId,
              inventoryId: p.id,
            }));
            setPicker(false);
          }}
        />
      )}
      {archive && (
        <ArchiveForm
          shop={shop}
          mutate={mutate}
          onClose={() => {
            setArchive(false);
            setPage(1);
          }}
        />
      )}
    </>
  );
}
