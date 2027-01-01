// Ekonomiska värden sparas i minsta valutaenhet (öre/cent).
// Kategorierna har stabila ID:n, så användarens språkval påverkar inte sparade utgifter.
export const expenseCategories = [
  ["table", "Bordshyra"],
  ["materials", "Material"],
  ["travel", "Transport"],
  ["accommodation", "Boende"],
  ["packaging", "Förpackning"],
  ["fees", "Avgifter"],
  ["marketing", "Marknadsföring"],
  ["other", "Övrigt"],
];

export const ALL_EVENTS = "all";
export const NO_EVENT = "unassigned";

export function matchesEvent(eventId, scope) {
  return (
    scope === ALL_EVENTS || (scope === NO_EVENT ? !eventId : eventId === scope)
  );
}

// Försäljningen finns antingen aktiv eller arkiverad. Arkivering flyttar
// posterna, så de räknas exakt en gång. Äldre fristående arkiv är okopplade.
export function collectSales(shop, scope = ALL_EVENTS) {
  const active = (shop.sales ?? []).map((sale) => ({
    ...sale,
    eventId: shop.activeEventId ?? null,
  }));
  const archived = (shop.archives ?? []).flatMap((archive) =>
    archive.sales.map((sale) => ({
      ...sale,
      eventId: archive.eventId ?? null,
    })),
  );
  return [...active, ...archived].filter((sale) =>
    matchesEvent(sale.eventId, scope),
  );
}

export function collectExpenses(shop, scope = ALL_EVENTS) {
  return (shop.expenses ?? []).filter((expense) =>
    matchesEvent(expense.eventId, scope),
  );
}
export const revenueOf = (sales) =>
  sales.reduce((total, sale) => total + sale.quantity * sale.priceCents, 0);
export const expenseTotal = (expenses) =>
  expenses.reduce((total, expense) => total + expense.amountCents, 0);

export function financeSummary(shop, scope = ALL_EVENTS) {
  const revenue = revenueOf(collectSales(shop, scope));
  const expenses = expenseTotal(collectExpenses(shop, scope));
  const event = shop.events.find((event) => event.id === scope);
  const budget = event?.budgetCents ?? null;
  return {
    revenue,
    expenses,
    result: revenue - expenses,
    budget,
    budgetRemaining: budget === null ? null : budget - expenses,
  };
}

// Används både i API och frontend. Valutabyte får aldrig tolka sparade belopp i en annan valuta.
export function hasFinancialRecords(shop) {
  return (
    [
      shop.sales,
      shop.archives,
      shop.inventory,
      shop.commissions,
      shop.expenses,
    ].some((rows) => rows?.length) ||
    shop.events.some((event) => event.budgetCents != null)
  );
}

// Alla uppdelningar räknas från snapshots, inte dagens produktpriser.
export function salesBreakdown(rows, keyOf, labelOf = keyOf) {
  const groups = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    const group = groups.get(key) ?? {
      key,
      label: labelOf(row),
      revenue: 0,
      quantity: 0,
    };
    group.revenue += row.priceCents * row.quantity;
    group.quantity += row.quantity;
    groups.set(key, group);
  }
  return [...groups.values()].sort(
    (a, b) => b.revenue - a.revenue || b.quantity - a.quantity,
  );
}

export function expensesByCategory(rows) {
  return expenseCategories
    .map(([key, label]) => ({
      key,
      label,
      amount: expenseTotal(rows.filter((item) => item.category === key)),
    }))
    .filter((group) => group.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}
