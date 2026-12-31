import { useTranslation } from "../i18n";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CircleAlert,
  ImagePlus,
  Package,
  Palette,
  Sticker,
  KeyRound,
  Heart,
  X,
} from "lucide-react";
import { money, remaining, readImage } from "../utils";

export function Button({
  children,
  icon: Icon,
  variant = "primary",
  className = "",
  ...props
}) {
  return (
    <button
      type="button"
      className={`btn btn-${variant} ${className}`}
      {...props}
    >
      {Icon && <Icon size={17} aria-hidden="true" />}
      {children}
    </button>
  );
}
export function Panel({ title, icon: Icon, action, children, className = "" }) {
  return (
    <section className={`panel ${className}`}>
      {title && (
        <div className="panel-heading">
          <h2>
            {Icon && <Icon size={19} aria-hidden="true" />}
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function TextLink({ children, onClick }) {
  return (
    <button className="text-link" onClick={onClick}>
      {children}
      <ArrowUpRight size={15} />
    </button>
  );
}
export function Stat({ icon: Icon, label, value, detail, tone = "" }) {
  return (
    <section className={`stat ${tone}`}>
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">
          <Icon size={20} />
        </span>
      </div>
      <strong>{value}</strong>
      <p>{detail}</p>
    </section>
  );
}
export function Empty({ icon: Icon = Package, title, detail, action }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon size={26} />
      </span>
      <strong>{title}</strong>
      {detail && <p>{detail}</p>}
      {action}
    </div>
  );
}
export function ErrorText({ message }) {
  const { t: tr } = useTranslation();
  return message ? (
    <div className="error" role="alert">
      <CircleAlert size={18} />
      <span>{tr(message)}</span>
    </div>
  ) : null;
}
export function Field({ label, children, hint, className = "" }) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
export function SelectOptions({ options, blank, allowEmpty = true, ...props }) {
  const { t: tr } = useTranslation();
  return (
    <select {...props}>
      {allowEmpty && <option value="">{blank ?? tr("Välj…")}</option>}
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  );
}
export function Modal({ title, subtitle, onClose, children, wide = false }) {
  const { t: tr } = useTranslation();
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "wide" : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="modal-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <Button variant="icon" aria-label={tr("Stäng")} onClick={onClose}>
          <X size={21} />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
export function FormActions({ onClose, busy, label, children }) {
  const { t: tr } = useTranslation();
  return (
    <div className="form-actions">
      {children}
      <Button variant="secondary" onClick={onClose} disabled={busy}>
        {tr("Avbryt")}
      </Button>
      <Button type="submit" disabled={busy}>
        {busy ? tr("Sparar…") : (label ?? tr("Spara"))}
      </Button>
    </div>
  );
}
export function useFormSubmit(onClose, action) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event, values) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action(typeof values === "function" ? values() : values);
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, submit };
}
export function ProductImage({ product, category = "", small = false }) {
  const { t: tr } = useTranslation();
  const [failed, setFailed] = useState(false);
  const c = category.toLowerCase(),
    Icon = c.includes("sticker")
      ? Sticker
      : c.includes("print")
        ? Palette
        : c.includes("key")
          ? KeyRound
          : c.includes("plush")
            ? Heart
            : Package;
  return (
    <div
      className={`product-picture ${small ? "small" : ""}`}
      data-kind={
        c.includes("sticker")
          ? "lavender"
          : c.includes("print")
            ? "amber"
            : c.includes("key")
              ? "blue"
              : "rose"
      }
    >
      {product.image && !failed ? (
        <img
          src={product.image}
          alt={product.name}
          onError={() => setFailed(true)}
        />
      ) : (
        <>
          <Icon size={small ? 24 : 38} strokeWidth={1.35} />
          {!small && <small>{tr("Ingen bild")}</small>}
        </>
      )}
    </div>
  );
}
export function ImagePicker({ value, onChange, label }) {
  const { t: tr } = useTranslation();
  const [error, setError] = useState("");
  return (
    <div className="image-picker">
      {value ? (
        <img src={value} alt={tr("Förhandsvisning")} />
      ) : (
        <ImagePlus size={27} />
      )}
      <div>
        <label className="field">
          <span>{label ?? tr("Produktbild (valfritt)")}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              setError("");
              try {
                onChange(await readImage(e.target.files?.[0]));
              } catch (err) {
                setError(err.message);
                e.target.value = "";
              }
            }}
          />
        </label>
        {value && (
          <button
            className="text-link"
            onClick={() => onChange("")}
            type="button"
          >
            {tr("Ta bort bild")}
          </button>
        )}
        <ErrorText message={error} />
      </div>
    </div>
  );
}
export function Progress({ product }) {
  const { t: tr } = useTranslation();
  if (product.goal == null) return null;
  const left = remaining(product);
  return (
    <div className="goal-progress">
      <div>
        <strong>
          {product.quantity} / {product.goal}
          {tr(" st")}
        </strong>
        <span>{left ? left + tr(" kvar") : tr("Målet nått")}</span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label={tr("Tillverkningsmål")}
        aria-valuenow={Math.min(product.quantity, product.goal)}
        aria-valuemin={0}
        aria-valuemax={product.goal}
      >
        <div
          style={{
            width: Math.min(100, (product.quantity / product.goal) * 100) + "%",
          }}
        />
      </div>
    </div>
  );
}
export function Price({ value, currency }) {
  const { locale } = useTranslation();
  return <span className="price">{money(value, currency, locale)}</span>;
}
