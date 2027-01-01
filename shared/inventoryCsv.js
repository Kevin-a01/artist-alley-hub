// Svenska och engelska kalkylblad kan använda olika rubriker och avgränsare.
// Ingen produkt skrivs över: varje giltig rad skapar en ny produkt.
export const inventoryCsvHeaders = [
  "name",
  "group",
  "price",
  "quantity",
  "category",
  "maker",
  "goal",
];
const aliases = {
  name: ["name", "product", "product name", "namn", "produkt", "produktnamn"],
  group: ["group", "grupp", "produktgrupp"],
  price: ["price", "pris", "unit price", "styckepris"],
  quantity: ["quantity", "stock", "antal", "antal i lager", "lagersaldo"],
  category: ["category", "kategori"],
  maker: ["maker"],
  goal: ["goal", "production goal", "mål", "tillverkningsmål"],
};
const keyOf = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase();
const productKey = (row) =>
  JSON.stringify([keyOf(row.name), keyOf(row.group), row.makerId ?? null]);

// Identifiera avgränsaren i rubrikraden, även när rubrikerna är inom citattecken.
function delimiterOf(text) {
  let quoted = false;
  const counts = { ",": 0, ";": 0, "\t": 0 };
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    else if (!quoted) {
      if (char === "\r" || char === "\n") break;
      if (Object.hasOwn(counts, char)) counts[char]++;
    }
  }
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
}

// Läs citerade fält, dubbla citattecken, CRLF och radbrytningar inuti fält.
export function parseCsv(text) {
  if (typeof text !== "string" || text.length > 500000)
    throw new Error("CSV-filen får vara högst 500 KB.");
  text = text.replace(/^\uFEFF/, "");
  const delimiter = delimiterOf(text);
  const rows = [];
  let row = [],
    field = "",
    quoted = false,
    closed = false;
  function endField() {
    row.push(field.trim());
    field = "";
    closed = false;
  }
  function endRow() {
    endField();
    if (row.some(Boolean)) rows.push(row);
    row = [];
    if (rows.length > 501)
      throw new Error("Importera högst 500 produkter åt gången.");
  }
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
        closed = true;
      } else field += char;
    } else if (char === delimiter) endField();
    else if (char === "\r" || char === "\n") {
      endRow();
      if (char === "\r" && text[i + 1] === "\n") i++;
    } else if (char === '"') {
      if (closed || field.trim()) throw new Error("CSV-formatet är ogiltigt.");
      field = "";
      quoted = true;
    } else {
      if (closed && char.trim()) throw new Error("CSV-formatet är ogiltigt.");
      if (!closed) field += char;
    }
  }
  if (quoted) throw new Error("CSV-formatet är ogiltigt.");
  if (field || row.length || closed) endRow();
  return rows;
}

function cents(value) {
  const clean = value.replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(clean))
    throw new Error("Ange ett giltigt pris.");
  const result = Math.round(Number(clean) * 100);
  if (!Number.isSafeInteger(result) || result > 100000000)
    throw new Error("Priset är för högt.");
  return result;
}
function count(value, min = 0) {
  if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > 1000000)
    throw new Error("Antalet är ogiltigt.");
  return Number(value);
}
function choice(list, value, error) {
  if (!value) return null;
  const found = list.find((item) => keyOf(item.name) === keyOf(value));
  if (!found) throw new Error(error);
  return found.id;
}

export function previewInventoryCsv(text, shop) {
  let records;
  try {
    records = parseCsv(text);
  } catch (error) {
    return { rows: [], errors: [{ row: 0, message: error.message }] };
  }
  const header = records.shift() ?? [];
  const columns = header.map((name) =>
    inventoryCsvHeaders.find((key) => aliases[key].includes(keyOf(name))),
  );
  const known = columns.filter(Boolean);
  if (
    !records.length ||
    !["name", "price", "quantity"].every((key) => known.includes(key)) ||
    new Set(known).size !== known.length
  )
    return {
      rows: [],
      errors: [
        {
          row: 0,
          message:
            "CSV-filen behöver rubrikerna produktnamn, pris och antal samt minst en produkt.",
        },
      ],
    };
  const rows = [],
    errors = [];
  const keys = new Set(shop.inventory.map(productKey));
  for (const [index, record] of records.entries()) {
    try {
      if (record.length !== header.length)
        throw new Error("Raden har fel antal kolumner.");
      const values = Object.fromEntries(
        columns.map((key, i) => [key, record[i]]),
      );
      const name = values.name;
      const group = values.group ?? "";
      if (!name || name.length > 120 || group.length > 100)
        throw new Error("Produktnamn eller grupp är ogiltig.");
      if (values.goal && shop.modules?.production === false)
        throw new Error("Tillverkningsmål är avstängt.");
      const product = {
        name,
        group,
        priceCents: cents(values.price),
        quantity: count(values.quantity),
        categoryId: choice(
          shop.categories,
          values.category,
          "Kategorin finns inte. Skapa den i inställningar först.",
        ),
        makerId: choice(
          shop.makers,
          values.maker,
          "Makern finns inte. Skapa den i inställningar först.",
        ),
        goal: values.goal ? count(values.goal, 1) : null,
        image: "",
      };
      const key = productKey(product);
      if (keys.has(key))
        throw new Error("Produkten finns redan i butiken eller i filen.");
      keys.add(key);
      rows.push(product);
    } catch (error) {
      errors.push({ row: index + 2, message: error.message });
    }
  }
  return { rows, errors };
}

export function inventoryCsvRows(shop) {
  const nameOf = (options, id) =>
    options.find((item) => item.id === id)?.name ?? "";
  return [
    inventoryCsvHeaders,
    ...shop.inventory.map((p) => [
      p.name,
      p.group,
      p.priceCents / 100,
      p.quantity,
      nameOf(shop.categories, p.categoryId),
      nameOf(shop.makers, p.makerId),
      p.goal ?? "",
    ]),
  ];
}
