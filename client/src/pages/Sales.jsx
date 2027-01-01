import { useTranslation } from "../i18n";
import { moduleEnabled } from "../../../shared/workspace.js";
import { useState } from "react";
import QuickCheckout, { PendingCheckout } from "../components/QuickCheckout";
import useCheckoutQueue from "../hooks/useCheckoutQueue";
import {
  ShoppingBag,
  Package,
  Plus,
  Archive,
  Search,
  Trash2,
  CreditCard,
  Coins,
  Zap,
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
  dateText,
  nameOf,
} from "../utils";

export function SalesTable({ rows, currency, onDelete }) {
  const { t: tr, locale } = useTranslation();
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{tr("Produkt")}</th>
            <th>Maker</th>
            <th>{tr("Betalsätt")}</th>
            <th>{tr("Antal")}</th>
            <th>{tr("Belopp")}</th>
            {onDelete && (
              <th>
                <span className="sr-only">{tr("Åtgärd")}</span>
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
                {money(s.priceCents * s.quantity, currency, locale)}
              </td>
              {onDelete && (
                <td>
                  <Button
                    variant="icon"
                    aria-label={tr("Ångra ") + s.name}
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
  const { t: tr, locale } = useTranslation();
  const [search, setSearch] = useState("");
  const items = shop.inventory.filter(
    (p) =>
      p.quantity > 0 &&
      (p.name + " " + p.group).toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <Modal
      title={tr("Välj från Inventory")}
      subtitle={tr("Välj en produkt för att fylla i försäljningen.")}
      wide
      onClose={onClose}
    >
      <label className="search">
        <Search size={18} />
        <input
          placeholder={tr("Sök produkt eller grupp")}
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
              <span>{money(p.priceCents, shop.currency, locale)}</span>
              <small>
                {p.quantity}
                {tr(" i lager")}
              </small>
            </div>
          </button>
        ))}
      </div>
      {!items.length && <Empty title={tr("Inga produkter i lager")} />}
    </Modal>
  );
}
function ArchiveForm({ shop, mutate, onClose }) {
  const { t: tr, locale } = useTranslation();
  const [name, setName] = useState(
      shop.events.find((e) => e.id === shop.activeEventId)?.name || "",
    ),
    [date, setDate] = useState(today()),
    [eventId, setEventId] = useState(shop.activeEventId ?? "");
  const form = useFormSubmit(onClose, (body) =>
    mutate("/archives", "POST", body),
  );
  return (
    <Modal
      title={tr("Arkivera försäljning")}
      subtitle={tr(
        "Flyttar aktiva försäljningar till historiken. Lagersaldot ändras inte igen.",
      )}
      onClose={onClose}
    >
      <form
        className="stack"
        onSubmit={(e) =>
          form.submit(e, { name, date, eventId: eventId || null })
        }
      >
        <Field label={tr("Konvent eller tillfälle")}>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Field>
        {shop.events.length > 0 &&
          (moduleEnabled(shop, "calendar") || shop.activeEventId) && (
            <Field
              label={tr("Koppla till konvent")}
              hint={tr(
                "Kopplingen används för konventets budget och statistik.",
              )}
            >
              <select
                value={eventId}
                disabled={!!shop.activeEventId}
                onChange={(e) => {
                  const id = e.target.value;
                  setEventId(id);
                  const event = shop.events.find((item) => item.id === id);
                  if (event) setName(event.name);
                }}
              >
                <option value="">{tr("Utan konvent")}</option>
                {shop.events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name} · {dateText(event.date, locale)}
                  </option>
                ))}
              </select>
            </Field>
          )}
        <Field label={tr("Datum")}>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </Field>
        <div className="notice">
          {shop.sales.length}
          {tr(" försäljningar ·")}{" "}
          {money(salesValue(shop.sales), shop.currency, locale)}
        </div>
        <ErrorText message={form.error} />
        <FormActions
          busy={form.busy}
          onClose={onClose}
          label={tr("Arkivera")}
        />
      </form>
    </Modal>
  );
}
export default function Sales({ shop, mutate, user, readOnly = false }) {
  const { t: tr, locale } = useTranslation();
  const queue = useCheckoutQueue(shop, user, mutate);
  const [quick, setQuick] = useState(false);
  const pending = queue.records.length > 0;
  const quickEnabled = quick && !readOnly && moduleEnabled(shop, "inventory");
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
          <h1>{tr("Försäljning")}</h1>
          <p>
            {tr("Registrera köp och arkivera när ni är klara.")}
            {!moduleEnabled(shop, "history") &&
              tr(" Aktivera Historik för att visa arkiverade köp.")}
          </p>
        </div>
        <div className="dashboard-heading-actions">
          {moduleEnabled(shop, "inventory") && (
            <Button
              icon={Zap}
              variant={quick ? "secondary" : "primary"}
              disabled={readOnly}
              onClick={() => setQuick((value) => !value)}
            >
              {tr(quick ? "Vanlig försäljning" : "Snabbkassa")}
            </Button>
          )}
          <Button
            variant="secondary"
            icon={Archive}
            disabled={
              readOnly ||
              !shop.sales.length ||
              pending ||
              queue.syncing ||
              !queue.online
            }
            onClick={() => setArchive(true)}
          >
            {tr("Arkivera försäljning")}
          </Button>
        </div>
      </div>
      <PendingCheckout queue={queue} currency={shop.currency} />
      {quickEnabled ? (
        <div className="quick-summary">
          {moduleEnabled(shop, "calendar") && (
            <Field label={tr("Aktivt konvent")}>
              <SelectOptions
                options={shop.events}
                blank={tr("Inget aktivt konvent")}
                value={shop.activeEventId || ""}
                disabled={
                  !!shop.sales.length ||
                  pending ||
                  queue.syncing ||
                  !queue.online
                }
                onChange={(e) =>
                  mutate("/active-event", "PATCH", {
                    eventId: e.target.value,
                  }).catch(() => {})
                }
              />
            </Field>
          )}
          <div>
            <small>{tr("Aktiv försäljning")}</small>
            <strong>
              {money(salesValue(shop.sales), shop.currency, locale)}
            </strong>
          </div>
          <div>
            <small>{tr("Sålda produkter")}</small>
            <strong>
              {shop.sales.reduce((sum, row) => sum + row.quantity, 0)}{" "}
              {tr("st")}
            </strong>
          </div>
        </div>
      ) : (
        <div className="stats-grid three">
          <Stat
            icon={Coins}
            label={tr("Aktiv försäljning")}
            value={money(salesValue(shop.sales), shop.currency, locale)}
            detail={tr("Ej arkiverat")}
            tone="accent"
          />
          <Stat
            icon={ShoppingBag}
            label={tr("Sålda produkter")}
            value={shop.sales.reduce((s, p) => s + p.quantity, 0) + tr(" st")}
            detail={shop.sales.length + tr(" registreringar")}
          />
          <Stat
            icon={CreditCard}
            label={tr("Betalsätt")}
            value={shop.payments.length}
            detail={tr("Anpassas i inställningar")}
          />
        </div>
      )}
      {quickEnabled ? (
        <QuickCheckout shop={shop} queue={queue} />
      ) : (
        <div className="sales-grid">
          <Panel title={tr("Ny försäljning")} icon={ShoppingBag}>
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
                <Field label={tr("Aktivt konvent")}>
                  <SelectOptions
                    options={shop.events}
                    blank={tr("Inget aktivt konvent")}
                    value={shop.activeEventId || ""}
                    disabled={
                      !!shop.sales.length ||
                      pending ||
                      queue.syncing ||
                      !queue.online
                    }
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
                  {tr("Välj från Inventory")}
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
                    <small>
                      {selected.quantity}
                      {tr(" st kvar i lager")}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => update("inventoryId", null)}
                  >
                    {tr("Byt till fritext")}
                  </button>
                </div>
              )}
              <Field label={tr("Produktnamn")}>
                <input
                  required
                  value={values.name}
                  readOnly={!!selected}
                  onChange={(e) => update("name", e.target.value)}
                  placeholder={tr("Skriv produktnamn")}
                />
              </Field>
              <div className="form-grid">
                <Field label={tr("Pris (") + shop.currency + ")"}>
                  <input
                    required
                    inputMode="decimal"
                    value={values.price}
                    onChange={(e) => update("price", e.target.value)}
                  />
                </Field>
                <Field label={tr("Antal")}>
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
              <Field label={tr("Betalsätt")}>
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
              <Button
                type="submit"
                disabled={
                  readOnly ||
                  form.busy ||
                  pending ||
                  queue.syncing ||
                  !queue.online
                }
                icon={Plus}
              >
                {tr("Registrera försäljning")}
              </Button>
            </form>
          </Panel>
          <div className="stack">
            <Panel title={tr("Sålda produkter")} icon={ShoppingBag}>
              <label className="search">
                <Search size={17} />
                <input
                  aria-label={tr("Sök försäljning")}
                  placeholder={tr("Sök försäljning")}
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
                          tr(
                            "Ångra försäljningen och återställ eventuellt lagersaldo?",
                          ),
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
                      {tr("Föregående")}
                    </Button>
                    <span>
                      {current} / {pages}
                    </span>
                    <Button
                      variant="secondary"
                      disabled={current === pages}
                      onClick={() => setPage(current + 1)}
                    >
                      {tr("Nästa")}
                    </Button>
                  </div>
                </>
              ) : (
                <Empty
                  icon={ShoppingBag}
                  title={tr("Inga försäljningar")}
                  detail={tr("Registrera en produkt från formuläret.")}
                />
              )}
            </Panel>
            <Panel title={tr("Betalningsöversikt")} icon={CreditCard}>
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
                        salesValue(
                          shop.sales.filter((s) => s.payment === name),
                        ),
                        shop.currency,
                        locale,
                      )}
                    </strong>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </div>
      )}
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
