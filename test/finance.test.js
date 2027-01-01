import { test } from "node:test";
import assert from "node:assert/strict";
import {
  collectSales,
  collectExpenses,
  financeSummary,
  revenueOf,
  salesBreakdown,
  expensesByCategory,
  NO_EVENT,
  hasFinancialRecords,
} from "../shared/finance.js";
import { encodeCsv } from "../shared/csv.js";

test("Summering räknar aktiva och arkiverade snapshots utan att blanda konvent", () => {
  const active = { name: "Charm", priceCents: 500, quantity: 2, maker: "Alex" };
  const shop = {
    activeEventId: "a",
    sales: [active],
    archives: [
      { eventId: "b", sales: [{ ...active, priceCents: 200, quantity: 3 }] },
      { sales: [{ ...active, quantity: 1 }] },
    ],
    events: [
      { id: "a", budgetCents: 300 },
      { id: "b", budgetCents: null },
    ],
    inventory: [],
    commissions: [],
    expenses: [
      { eventId: "a", amountCents: 400, category: "table" },
      { eventId: null, amountCents: 50, category: "materials" },
    ],
  };
  assert.equal(collectSales(shop).length, 3);
  assert.equal(revenueOf(collectSales(shop)), 2100);
  assert.equal(collectExpenses(shop, NO_EVENT).length, 1);
  assert.equal(financeSummary(shop, NO_EVENT).result, 450);
  assert.deepEqual(financeSummary(shop, "a"), {
    revenue: 1000,
    expenses: 400,
    result: 600,
    budget: 300,
    budgetRemaining: -100,
  });
  assert.equal(financeSummary(shop, "b").budgetRemaining, null);
  assert.equal(
    salesBreakdown(collectSales(shop), (row) => row.name)[0].quantity,
    6,
  );
  assert.equal(expensesByCategory(shop.expenses)[0].key, "table");
  assert.equal(hasFinancialRecords(shop), true);
  // Beräkningen ändrar inte butikens snapshots.
  assert.equal(active.eventId, undefined);
});

test("CSV escaping bevarar text och tal, skyddar mot formelinjektion och stöder svenska", () => {
  const rows = [
    ["Product", "Amount", "Note"],
    ['Sticker "Blue", XL', -12.5, "=1+1"],
    ["  @SUM(A1)", 2, "line\nbreak"],
  ];
  const en = encodeCsv(rows, "en");
  assert.ok(en.startsWith("\uFEFF"));
  assert.ok(en.includes('"Sticker ""Blue"", XL",-12.5,"\'=1+1"'));
  assert.ok(en.includes('"\'  @SUM(A1)",2,"line\nbreak"'));
  const sv = encodeCsv(rows, "sv");
  assert.ok(sv.includes("; -12,5;".replace(" ", "")));
});
