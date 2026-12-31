export const money = (cents, currency, locale = "en-GB") =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format((Number(cents) || 0) / 100);
export const salesValue = (rows) =>
  rows.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);
export const inventoryValue = (rows) => salesValue(rows);
export const remaining = (item) =>
  item.goal == null ? 0 : Math.max(0, item.goal - item.quantity);
export const totalRemaining = (rows) =>
  rows.reduce((sum, item) => sum + remaining(item), 0);
export const nameOf = (options, id) =>
  options.find((item) => item.id === id)?.name || "—";
export const today = () => dayKey(new Date());
export function dayKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function localDate(value) {
  return new Date(value.includes("T") ? value : value + "T12:00:00");
}
export const dateText = (value, locale = "en-GB") =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(localDate(value));
export const dayDistance = (value) => {
  const [y, m, d] = value.split("-").map(Number),
    now = new Date();
  return Math.round(
    (Date.UTC(y, m - 1, d) -
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) /
      86400000,
  );
};
export const parsePrice = (value) => {
  const clean = String(value).trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(clean))
    throw new Error("Ange ett giltigt pris.");
  const cents = Math.round(Number(clean) * 100);
  if (!Number.isSafeInteger(cents) || cents > 100000000)
    throw new Error("Priset är för högt.");
  return cents;
};
export function parseCount(value, min = 0) {
  if (!/^\d+$/.test(String(value).trim()))
    throw new Error("Ange ett giltigt heltal.");
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > 1000000)
    throw new Error("Antalet är ogiltigt.");
  return parsed;
}
export async function readImage(file) {
  if (!file) return "";
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 1048576
  )
    throw new Error("Välj JPG, PNG eller WebP (max 1 MB).");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
export const themeOptions = [
  ["sage", "Salvia", "#657f66"],
  ["rose", "Rosé", "#a65873"],
  ["lavender", "Lavendel", "#7964a8"],
  ["ocean", "Havsblå", "#547c9d"],
  ["amber", "Terrakotta", "#ae6e45"],
];
export const currencies = ["SEK", "EUR", "USD", "GBP", "NOK", "DKK"];
