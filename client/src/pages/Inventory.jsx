import { useTranslation } from "../i18n";
import { moduleEnabled } from "../../../shared/workspace.js";
import { useState } from "react";
import InventoryImport from "../components/InventoryImport";
import { inventoryCsvRows } from "../../../shared/inventoryCsv.js";
import { downloadCsv } from "../exportCsv";
import {
  Package,
  Plus,
  Search,
  Target,
  Coins,
  Minus,
  Pencil,
  Trash2,
  Upload,
  Download,
} from "lucide-react";
import {
  Button,
  Empty,
  Field,
  SelectOptions,
  Modal,
  FormActions,
  ErrorText,
  useFormSubmit,
  ImagePicker,
  ProductImage,
  Progress,
  Stat,
} from "../components/UI";
import {
  money,
  inventoryValue,
  totalRemaining,
  nameOf,
  remaining,
  parsePrice,
  parseCount,
} from "../utils";

function ProductForm({ shop, item, onClose, mutate }) {
  const { t: tr } = useTranslation();
  const production = moduleEnabled(shop, "production");
  const [values, setValues] = useState({
    name: item?.name ?? "",
    group: item?.group ?? "",
    categoryId: item?.categoryId ?? "",
    makerId: item?.makerId ?? "",
    price: item ? String(item.priceCents / 100) : "",
    quantity: String(item?.quantity ?? 0),
    goal: item?.goal == null ? "" : String(item.goal),
    hasGoal: item?.goal != null,
    image: item?.image ?? "",
  });
  const update = (key, value) => setValues((v) => ({ ...v, [key]: value }));
  const form = useFormSubmit(onClose, (body) =>
    mutate(
      "/inventory" + (item ? "/" + item.id : ""),
      item ? "PATCH" : "POST",
      body,
    ),
  );
  const input = (key, props = {}) => (
    <input
      {...props}
      value={values[key]}
      onChange={(e) => update(key, e.target.value)}
    />
  );
  return (
    <Modal
      title={item ? tr("Redigera produkt") : tr("Ny lagerprodukt")}
      subtitle={
        production
          ? tr("Produktbild och tillverkningsmål är valfria.")
          : tr("Produktbild är valfri.")
      }
      onClose={onClose}
    >
      <form
        className="stack"
        onSubmit={(e) =>
          form.submit(e, () => ({
            ...values,
            priceCents: parsePrice(values.price),
            quantity: parseCount(values.quantity),
            goal: production
              ? values.hasGoal
                ? parseCount(values.goal, 1)
                : null
              : (item?.goal ?? null),
            expectedQuantity: item?.quantity,
          }))
        }
      >
        <Field label={tr("Produktnamn")}>
          {input("name", {
            required: true,
            maxLength: 120,
            placeholder: tr("T.ex. Strawberry Sticker"),
          })}
        </Field>
        <Field
          label={tr("Produktgrupp (valfritt)")}
          hint={tr("Samma gruppnamn samlar varianter i inventory.")}
        >
          {input("group", {
            maxLength: 100,
            placeholder: tr("T.ex. Garden friends"),
            list: "product-groups",
          })}
          <datalist id="product-groups">
            {[
              ...new Set(shop.inventory.map((p) => p.group).filter(Boolean)),
            ].map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </Field>
        <div className="form-grid">
          <Field label={tr("Kategori")}>
            <SelectOptions
              options={shop.categories}
              blank={tr("Ingen kategori")}
              value={values.categoryId}
              onChange={(e) => update("categoryId", e.target.value)}
            />
          </Field>
          <Field label="Maker">
            <SelectOptions
              options={shop.makers}
              blank={tr("Ingen maker")}
              value={values.makerId}
              onChange={(e) => update("makerId", e.target.value)}
            />
          </Field>
        </div>
        <div className="form-grid">
          <Field label={tr("Pris (") + shop.currency + ")"}>
            {input("price", {
              required: true,
              inputMode: "decimal",
              placeholder: "0",
            })}
          </Field>
          <Field label={tr("Antal i lager")}>
            {input("quantity", {
              required: true,
              type: "number",
              min: 0,
              step: 1,
            })}
          </Field>
        </div>
        {production && (
          <div className="goal-box">
            <label className="checkbox-row">
              <Target size={19} />
              {tr(" Sätt ett tillverkningsmål")}
              <input
                type="checkbox"
                checked={values.hasGoal}
                onChange={(e) => update("hasGoal", e.target.checked)}
              />
            </label>
            {values.hasGoal && (
              <Field label={tr("Önskat antal i lager")}>
                {input("goal", {
                  required: true,
                  type: "number",
                  min: 1,
                  step: 1,
                })}
              </Field>
            )}
          </div>
        )}
        <ImagePicker
          value={values.image}
          onChange={(v) => update("image", v)}
        />
        <ErrorText message={form.error} />
        <FormActions
          onClose={onClose}
          busy={form.busy}
          label={tr("Spara produkt")}
        >
          {item && (
            <Button
              variant="danger"
              icon={Trash2}
              disabled={form.busy}
              onClick={() => {
                if (window.confirm(tr("Ta bort produkten?")))
                  mutate("/inventory/" + item.id, "DELETE")
                    .then(onClose)
                    .catch(() => {});
              }}
            >
              {tr("Ta bort")}
            </Button>
          )}
        </FormActions>
      </form>
    </Modal>
  );
}
export default function Inventory({ shop, mutate }) {
  const [importing, setImporting] = useState(false);
  const { t: tr, locale, language } = useTranslation();
  const production = moduleEnabled(shop, "production");
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState(""),
    [filter, setFilter] = useState(""),
    [maker, setMaker] = useState(""),
    [editing, setEditing] = useState(null);
  const items = shop.inventory
    .filter(
      (p) =>
        (p.name + " " + p.group).toLowerCase().includes(search.toLowerCase()) &&
        (!category || p.categoryId === category) &&
        (!maker || p.makerId === maker) &&
        (!filter ||
          (filter === "goals"
            ? remaining(p) > 0
            : filter === "empty"
              ? p.quantity === 0
              : p.quantity > 0)),
    )
    .sort(
      (a, b) =>
        (a.group || a.name).localeCompare(b.group || b.name, locale) ||
        a.name.localeCompare(b.name, locale),
    );
  const adjust = (p, delta) =>
    mutate("/inventory/" + p.id + "/adjust", "POST", { delta }).catch(() => {});
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Inventory</h1>
          <p>
            {production
              ? tr("Produkter, varianter och tillverkningsmål.")
              : tr("Produkter, varianter och lagersaldo.")}
          </p>
        </div>
        <div className="dashboard-heading-actions">
          <Button
            icon={Upload}
            variant="secondary"
            onClick={() => setImporting(true)}
          >
            {tr("Importera CSV")}
          </Button>
          <Button
            icon={Download}
            variant="secondary"
            disabled={!shop.inventory.length}
            onClick={() =>
              downloadCsv("inventory.csv", inventoryCsvRows(shop), language)
            }
          >
            {tr("Exportera CSV")}
          </Button>
          <Button icon={Plus} onClick={() => setEditing({})}>
            {tr("Ny produkt")}
          </Button>
        </div>
      </div>
      <div className="stats-grid workspace-stats">
        <Stat
          icon={Package}
          label={tr("Antal i lager")}
          value={shop.inventory.reduce((s, p) => s + p.quantity, 0) + tr(" st")}
          detail={shop.inventory.length + tr(" produkter")}
        />
        <Stat
          icon={Coins}
          label={tr("Lagervärde")}
          value={money(inventoryValue(shop.inventory), shop.currency, locale)}
          detail={tr("Pris × lagersaldo")}
        />
        {production && (
          <Stat
            icon={Target}
            label={tr("Kvar att tillverka")}
            value={totalRemaining(shop.inventory) + tr(" st")}
            detail={tr("Utifrån era lagermål")}
            tone="accent"
          />
        )}
      </div>
      <div className="filter-bar">
        <label className="search">
          <Search size={18} />
          <input
            aria-label={tr("Sök produkter")}
            placeholder={tr("Sök produkt eller grupp")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <SelectOptions
          aria-label={tr("Kategori")}
          options={shop.categories}
          blank={tr("Alla kategorier")}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <SelectOptions
          aria-label="Maker"
          options={shop.makers}
          blank={tr("Alla makers")}
          value={maker}
          onChange={(e) => setMaker(e.target.value)}
        />
        <select
          aria-label={tr("Lagerstatus")}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">{tr("Alla produkter")}</option>
          {production && (
            <option value="goals">{tr("Kvar att tillverka")}</option>
          )}
          <option value="empty">{tr("Slut i lager")}</option>
          <option value="stock">{tr("Finns i lager")}</option>
        </select>
      </div>
      {items.length ? (
        <div className="product-grid">
          {items.map((p) => (
            <article className="product-card" key={p.id}>
              <button
                className="picture-button"
                onClick={() => setEditing({ item: p })}
                aria-label={tr("Redigera ") + p.name}
              >
                <ProductImage
                  product={p}
                  category={nameOf(shop.categories, p.categoryId)}
                />
              </button>
              <div className="product-info">
                <div className="product-title">
                  <div>
                    {p.group && <small>{p.group}</small>}
                    <h3>{p.name}</h3>
                  </div>
                  <Button
                    variant="icon"
                    aria-label={tr("Redigera ") + p.name}
                    onClick={() => setEditing({ item: p })}
                  >
                    <Pencil size={16} />
                  </Button>
                </div>
                <div className="product-meta">
                  <span className="chip">
                    {nameOf(shop.categories, p.categoryId)}
                  </span>
                  <span className="chip subtle">
                    {nameOf(shop.makers, p.makerId)}
                  </span>
                </div>
                <strong className="product-price">
                  {money(p.priceCents, shop.currency, locale)}
                </strong>
                <div className="stock-row">
                  <div>
                    <small>{tr("I lager")}</small>
                    <strong className={p.quantity === 0 ? "warn-text" : ""}>
                      {p.quantity}
                      {tr(" st")}
                    </strong>
                  </div>
                  <div className="stepper">
                    <Button
                      variant="icon"
                      aria-label={tr("Minska ") + p.name}
                      disabled={!p.quantity}
                      onClick={() => adjust(p, -1)}
                    >
                      <Minus size={16} />
                    </Button>
                    <Button
                      variant="icon"
                      aria-label={tr("Öka ") + p.name}
                      onClick={() => adjust(p, 1)}
                    >
                      <Plus size={16} />
                    </Button>
                  </div>
                </div>
                {production && <Progress product={p} />}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title={tr("Inga produkter hittades")}
          detail={tr("Ändra filter eller lägg till en ny produkt.")}
          action={
            <Button icon={Plus} onClick={() => setEditing({})}>
              {tr("Ny produkt")}
            </Button>
          }
        />
      )}
      {importing && (
        <InventoryImport
          shop={shop}
          mutate={mutate}
          onClose={() => setImporting(false)}
        />
      )}
      {editing && (
        <ProductForm
          shop={shop}
          item={editing.item}
          onClose={() => setEditing(null)}
          mutate={mutate}
        />
      )}
    </>
  );
}
