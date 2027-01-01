import { test } from "node:test";
import assert from "node:assert/strict";
import {
  previewInventoryCsv,
  parseCsv,
  inventoryCsvRows,
} from "../shared/inventoryCsv.js";
import { encodeCsv } from "../shared/csv.js";
import {
  readPending,
  stashPending,
  removePending,
  pendingQuantity,
} from "../client/src/hooks/useCheckoutQueue.js";

const shop = {
  inventory: [],
  categories: [{ id: "c", name: "Stickers" }],
  makers: [{ id: "m", name: "Alex" }],
  modules: { production: true },
};
test("CSV-import stöder svenska priser, BOM, citattecken, tabbar och rader med radbrytningar", () => {
  const text =
    '\uFEFFProduktnamn;Produktgrupp;Pris;Antal;Kategori;Maker;Tillverkningsmål\r\n"Sticker; ""blue""";Garden;12,50;0;Stickers;Alex;10';
  const preview = previewInventoryCsv(text, shop);
  assert.deepEqual(preview.errors, []);
  assert.deepEqual(preview.rows, [
    {
      name: 'Sticker; "blue"',
      group: "Garden",
      priceCents: 1250,
      quantity: 0,
      categoryId: "c",
      makerId: "m",
      goal: 10,
      image: "",
    },
  ]);
  assert.deepEqual(
    parseCsv('name,group,price,quantity\n"Hello\nworld",Print,5,1'),
    [
      ["name", "group", "price", "quantity"],
      ["Hello\nworld", "Print", "5", "1"],
    ],
  );
  assert.equal(
    previewInventoryCsv("name\tprice\tquantity\nA\t1.99\t2", shop).rows[0]
      .priceCents,
    199,
  );
  const data = { ...shop, inventory: preview.rows };
  assert.deepEqual(
    previewInventoryCsv(encodeCsv(inventoryCsvRows(data), "sv"), shop),
    preview,
  );
});
test("CSV-import visar radfel för ogiltiga värden, okända kategorier och dubbletter", () => {
  const text =
    "name,price,quantity,category,maker\nA,10,1,Unknown,Alex\nB,-1,2,,Alex\nC,10,1,Stickers,Alex\nC,12,2,Stickers,Alex";
  const preview = previewInventoryCsv(text, shop);
  assert.equal(preview.rows.length, 1);
  assert.deepEqual(
    preview.errors.map((item) => item.row),
    [2, 3, 5],
  );
  assert.equal(
    previewInventoryCsv("name,price,quantity\nA,3,2\nB,4", shop).errors[0].row,
    3,
  );
  assert.equal(
    previewInventoryCsv('name,price,quantity\n"oops,2,3', shop).errors.length,
    1,
  );
  assert.equal(
    previewInventoryCsv("name,price,quantity,goal\nA,1,0,10", {
      ...shop,
      modules: { production: false },
    }).errors.length,
    1,
  );
  assert.equal(
    previewInventoryCsv(
      "name,price,quantity\n" +
        Array.from({ length: 501 }, (_, i) => "Item" + i + ",1,1").join("\n"),
      shop,
    ).errors.length,
    1,
  );
});
test("Offlinekö överlever nya läsningar och är separat per konto och butik", () => {
  const values = new Map();
  const storage = {
    get length() {
      return values.size;
    },
    key: (i) => [...values.keys()][i],
    getItem: (k) => values.get(k) ?? null,
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
  };
  const entry = (id, soldAt, quantity) => ({
    body: { clientId: id, soldAt, lines: [{ inventoryId: "p", quantity }] },
    labels: ["Sticker"],
  });
  const first = entry("first", "2026-12-01T10:00:00Z", 2),
    second = entry("second", "2026-12-01T11:00:00Z", 1);
  stashPending(storage, "a", "shop", second);
  stashPending(storage, "a", "shop", first);
  stashPending(storage, "b", "shop", second);
  stashPending(storage, "a", "other", second);
  assert.deepEqual(readPending(storage, "a", "shop"), [first, second]);
  assert.equal(pendingQuantity(readPending(storage, "a", "shop"), "p"), 3);
  removePending(storage, "a", "shop", "first");
  assert.deepEqual(readPending(storage, "a", "shop"), [second]);
  assert.deepEqual(readPending(storage, "b", "shop"), [second]);
  assert.deepEqual(readPending(storage, "a", "other"), [second]);
});

import {
  starterModules,
  starterDashboard,
  defaultModules,
  templates,
} from "../shared/workspace.js";

test("Nya arbetsytor startar med färre funktioner utan att ändra äldre standardmallar", () => {
  const modules = starterModules();
  assert.equal(modules.sales, true);
  assert.equal(modules.inventory, true);
  assert.equal(modules.expenses, false);
  assert.equal(modules.analytics, false);
  assert.equal(modules.commissions, false);
  assert.equal(defaultModules().expenses, true);
  const dashboard = starterDashboard(modules);
  assert.equal(dashboard.inventory, true);
  assert.equal(dashboard.productionPlan, false);
  assert.equal(dashboard.checklist, false);
  assert.equal(dashboard.analytics, false);
  const commissions = starterModules(
    templates.find((t) => t.id === "commissions"),
  );
  assert.equal(commissions.commissions, true);
  assert.equal(starterDashboard(commissions).commissions, true);
});
