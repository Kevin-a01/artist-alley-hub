import { useRef, useState } from "react";
import {
  Check,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  WifiOff,
  RefreshCw,
  Download,
} from "lucide-react";
import {
  Button,
  Empty,
  ErrorText,
  Field,
  Panel,
  ProductImage,
  SelectOptions,
} from "./UI";
import { useTranslation } from "../i18n";
import { money, nameOf, parsePrice } from "../utils";
import { pendingQuantity } from "../hooks/useCheckoutQueue";
import { downloadCsv } from "../exportCsv";
import { hasAccess } from "../../../shared/billing.js";

export function PendingCheckout({ queue, currency }) {
  const { t: tr, locale, language } = useTranslation();
  if (!queue.ready && !queue.error) return null;
  if (!queue.records.length && queue.online && !queue.error) return null;
  return (
    <section className="pending-checkout">
      <div className="pending-heading">
        <div>
          <strong>
            {queue.online
              ? tr("Väntande synkning")
              : tr("Offline – snabbkassan fungerar lokalt")}
          </strong>
          <p>
            {tr(
              "Köp i kön finns på den här enheten tills servern har bekräftat dem. Arkivera först när kön är tom.",
            )}
          </p>
        </div>
        {queue.records.length > 0 && (
          <div className="dashboard-heading-actions">
            <Button
              variant="secondary"
              icon={Download}
              onClick={() =>
                downloadCsv(
                  "pending-sales.csv",
                  [
                    [
                      "checkoutId",
                      "roundId",
                      "eventId",
                      "date",
                      "currency",
                      "payment",
                      "product",
                      "inventoryId",
                      "makerId",
                      "quantity",
                      "unitPrice",
                    ],
                    ...queue.records.flatMap((record) =>
                      record.body.lines.map((line, index) => [
                        record.body.clientId,
                        record.body.roundId,
                        record.body.eventId,
                        record.body.soldAt,
                        record.body.currency,
                        record.payment,
                        record.labels[index],
                        line.inventoryId,
                        line.makerId,
                        line.quantity,
                        line.priceCents / 100,
                      ]),
                    ),
                  ],
                  language,
                )
              }
            >
              {tr("Exportera kö")}
            </Button>
            <Button
              icon={RefreshCw}
              variant="secondary"
              disabled={!queue.online || queue.syncing}
              onClick={queue.sync}
            >
              {queue.syncing ? tr("Synkar…") : tr("Synka köp")}
            </Button>
          </div>
        )}
      </div>
      {queue.records.map((record) => (
        <div key={record.body.clientId} className="pending-row">
          <div>
            <strong>{record.labels.join(" · ")}</strong>
            <small>
              {new Date(record.body.soldAt).toLocaleString(locale)} ·{" "}
              {record.payment}
            </small>
          </div>
          <strong>
            {money(
              record.body.lines.reduce(
                (sum, line) => sum + line.priceCents * line.quantity,
                0,
              ),
              record.body.currency || currency,
              locale,
            )}
          </strong>
          <Button
            variant="icon"
            icon={Trash2}
            disabled={queue.syncing}
            title={tr("Ta bort från kön")}
            aria-label={tr("Ta bort från kön")}
            onClick={() => {
              if (
                window.confirm(
                  tr(
                    "Ta bort köposten lokalt? Kontrollera först om köpet redan finns på servern. Detta ångrar inte en sparad försäljning.",
                  ),
                )
              )
                queue.discard(record.body.clientId);
            }}
          />
        </div>
      ))}
      <ErrorText message={queue.error} />
    </section>
  );
}

export default function QuickCheckout({ shop, queue }) {
  const { t: tr, locale } = useTranslation();
  const [search, setSearch] = useState(""),
    [category, setCategory] = useState("");
  const [cart, setCart] = useState([]),
    [paymentId, setPaymentId] = useState(shop.payments[0]?.id ?? "");
  const [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const submitting = useRef(false);
  const cartSection = useRef(null);
  const stock = (product) =>
    Math.max(0, product.quantity - pendingQuantity(queue.records, product.id));
  const products = shop.inventory.filter(
    (p) =>
      (!category || p.categoryId === category) &&
      (p.name + " " + p.group).toLowerCase().includes(search.toLowerCase()),
  );
  function add(product) {
    setMessage("");
    setError("");
    setCart((previous) => {
      const line = previous.find((row) => row.inventoryId === product.id);
      if (
        (line?.quantity ?? 0) >= stock(product) ||
        (!line && previous.length >= 100)
      )
        return previous;
      return line
        ? previous.map((row) =>
            row.inventoryId === product.id
              ? { ...row, quantity: row.quantity + 1 }
              : row,
          )
        : [
            ...previous,
            {
              inventoryId: product.id,
              quantity: 1,
              price: String(product.priceCents / 100),
              makerId: product.makerId || shop.makers[0]?.id || "",
            },
          ];
    });
  }
  function change(productId, values) {
    setCart((previous) =>
      previous.map((row) =>
        row.inventoryId === productId ? { ...row, ...values } : row,
      ),
    );
  }
  function remove(productId) {
    setCart((previous) =>
      previous.filter((row) => row.inventoryId !== productId),
    );
  }
  let total = 0,
    valid = true;
  try {
    total = cart.reduce(
      (sum, line) => sum + parsePrice(line.price) * line.quantity,
      0,
    );
    valid = cart.every((line) => {
      const p = shop.inventory.find((item) => item.id === line.inventoryId);
      return (
        p &&
        stock(p) >= line.quantity &&
        shop.makers.some((m) => m.id === line.makerId)
      );
    });
  } catch {
    valid = false;
  }
  function confirm() {
    if (submitting.current || !cart.length || !queue.ready || !valid) return;
    if (shop.billing && !hasAccess(shop.billing)) {
      setError(
        "Provperioden eller abonnemanget har gått ut. Arbetsytan är skrivskyddad.",
      );
      return;
    }
    submitting.current = true;
    setError("");
    setMessage("");
    try {
      const body = {
        clientId: crypto.randomUUID(),
        roundId: shop.salesRoundId,
        eventId: shop.activeEventId,
        currency: shop.currency,
        soldAt: new Date().toISOString(),
        paymentId,
        lines: cart.map(({ price, ...line }) => ({
          ...line,
          priceCents: parsePrice(price),
        })),
      };
      queue.enqueue({
        body,
        labels: cart.map((line) => {
          const product = shop.inventory.find((p) => p.id === line.inventoryId);
          return (
            line.quantity +
            " × " +
            (product.group ? product.group + " · " : "") +
            product.name
          );
        }),
        payment: shop.payments.find((p) => p.id === paymentId)?.name ?? "",
      });
      setCart([]);
      setMessage("Köpet registrerades i snabbkassan.");
    } catch (err) {
      setError(err.message);
    } finally {
      submitting.current = false;
    }
  }
  return (
    <div className="checkout-grid">
      <Panel title={tr("Välj produkter")} icon={ShoppingBag}>
        <div className="checkout-filters">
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
        </div>
        <div className="checkout-products">
          {products.map((product) => {
            const remaining =
              stock(product) -
              (cart.find((row) => row.inventoryId === product.id)?.quantity ??
                0);
            return (
              <button
                type="button"
                className="checkout-product"
                key={product.id}
                disabled={
                  remaining <= 0 ||
                  (cart.length >= 100 &&
                    !cart.some((row) => row.inventoryId === product.id))
                }
                onClick={() => add(product)}
              >
                <ProductImage
                  product={product}
                  category={nameOf(shop.categories, product.categoryId)}
                />
                <span className="checkout-product-info">
                  {product.group && <small>{product.group}</small>}
                  <strong>{product.name}</strong>
                  <span>
                    {money(product.priceCents, shop.currency, locale)}
                  </span>
                  <small>
                    {Math.max(0, remaining)} {tr("i lager")}
                  </small>
                </span>
                <span className="checkout-add">
                  <Plus size={18} />
                </span>
              </button>
            );
          })}
        </div>
        {!products.length && <Empty title={tr("Inga produkter hittades")} />}
      </Panel>
      <div className="checkout-cart-anchor" ref={cartSection}>
        <Panel title={tr("Varukorg")} className="checkout-cart">
          {cart.length === 0 ? (
            <Empty
              icon={ShoppingBag}
              title={tr("Varukorgen är tom")}
              detail={tr("Tryck på en produkt för att lägga till den.")}
            />
          ) : (
            <div className="checkout-lines">
              {cart.map((line) => {
                const product = shop.inventory.find(
                  (p) => p.id === line.inventoryId,
                );
                return (
                  <div className="checkout-line" key={line.inventoryId}>
                    <div className="checkout-line-heading">
                      <strong>
                        {product?.group ? product.group + " · " : ""}
                        {product?.name ?? tr("Posten finns inte.")}
                      </strong>
                      <Button
                        variant="icon"
                        icon={Trash2}
                        aria-label={tr("Ta bort") + " " + (product?.name ?? "")}
                        onClick={() => remove(line.inventoryId)}
                      />
                    </div>
                    <div className="checkout-line-inputs">
                      <div className="stepper">
                        <Button
                          variant="icon"
                          icon={Minus}
                          aria-label={tr("Minska ") + (product?.name ?? "")}
                          onClick={() =>
                            line.quantity === 1
                              ? remove(line.inventoryId)
                              : change(line.inventoryId, {
                                  quantity: line.quantity - 1,
                                })
                          }
                        />
                        <strong>{line.quantity}</strong>
                        <Button
                          variant="icon"
                          icon={Plus}
                          aria-label={tr("Öka ") + (product?.name ?? "")}
                          disabled={!product || line.quantity >= stock(product)}
                          onClick={() =>
                            change(line.inventoryId, {
                              quantity: line.quantity + 1,
                            })
                          }
                        />
                      </div>
                      <Field label={tr("Styckepris")}>
                        <input
                          inputMode="decimal"
                          value={line.price}
                          onChange={(e) =>
                            change(line.inventoryId, { price: e.target.value })
                          }
                        />
                      </Field>
                      <Field label="Maker">
                        <SelectOptions
                          options={shop.makers}
                          allowEmpty={false}
                          value={line.makerId}
                          onChange={(e) =>
                            change(line.inventoryId, {
                              makerId: e.target.value,
                            })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <Field label={tr("Betalsätt")}>
            <div className="options-row">
              {shop.payments.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className={"option " + (paymentId === p.id ? "chosen" : "")}
                  aria-pressed={paymentId === p.id}
                  onClick={() => setPaymentId(p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </Field>
          <div className="checkout-total">
            <span>{tr("Totalt")}</span>
            <strong>{money(total, shop.currency, locale)}</strong>
          </div>
          {!queue.online && (
            <p className="workspace-note">
              <WifiOff size={16} />{" "}
              {tr("Köpet sparas på enheten och synkas när nätet är tillbaka.")}
            </p>
          )}
          <ErrorText
            message={
              error ||
              (cart.length && !valid
                ? tr("Kontrollera pris, maker och tillgängligt lagersaldo.")
                : "")
            }
          />
          {message && (
            <p role="status" className="dashboard-layout-status">
              <Check size={16} />
              {tr(message)}
            </p>
          )}
          <Button
            icon={Check}
            className="full"
            disabled={
              !queue.ready ||
              !cart.length ||
              !valid ||
              !shop.payments.some((p) => p.id === paymentId)
            }
            onClick={confirm}
          >
            {tr("Bekräfta köp")}
          </Button>
          <p className="workspace-note">
            {tr(
              "Registrerar försäljningen – tar inte emot eller verifierar betalning.",
            )}
          </p>
        </Panel>
      </div>
      {cart.length > 0 && (
        <div className="checkout-mobile-bar">
          <Button
            className="full"
            icon={ShoppingBag}
            onClick={() =>
              cartSection.current?.scrollIntoView({
                block: "start",
                behavior: "smooth",
              })
            }
          >
            {tr("Visa varukorg")} ·{" "}
            {cart.reduce((sum, line) => sum + line.quantity, 0)} ·{" "}
            {money(total, shop.currency, locale)}
          </Button>
        </div>
      )}
    </div>
  );
}
