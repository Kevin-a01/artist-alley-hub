import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";
let server, base;
before(async () => {
  server = createApp().listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  base = "http://127.0.0.1:" + server.address().port + "/api";
});
after(() => new Promise((r) => server.close(r)));
async function call(path, method = "GET", token, body, status = 200) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const result = await res.json();
  assert.equal(res.status, status, JSON.stringify(result));
  return result;
}
const register = (name, email) =>
  call(
    "/auth/register",
    "POST",
    null,
    {
      name,
      email,
      password: "test-password",
      shopName: name + " Studio",
      currency: "SEK",
    },
    201,
  );
const shopPath = (session) => "/shops/" + session.shops[0].id;
test("Testkonton, autentisering och butiksisolering", async () => {
  await call("/me", "GET", null, undefined, 401);
  const a = await register("Alice", "alice@example.test"),
    b = await register("Bob", "bob@example.test");
  assert.notEqual(a.shops[0].id, b.shops[0].id);
  assert.equal(a.user.hash, undefined);
  await call(shopPath(a), "GET", b.token, undefined, 404);
  await call(shopPath(a) + "/inventory", "POST", b.token, {}, 404);
  await call(shopPath(a) + "/settings", "PATCH", b.token, {}, 404);
  await call(
    "/auth/login",
    "POST",
    null,
    { email: "alice@example.test", password: "bad" },
    401,
  );
  assert.equal(
    (
      await call("/auth/login", "POST", null, {
        email: "alice@example.test",
        password: "test-password",
      })
    ).user.id,
    a.user.id,
  );
  const created = await call(
    "/shops",
    "POST",
    a.token,
    { name: "Second", currency: "EUR", theme: "rose" },
    201,
  );
  assert.equal(created.inventory.length, 0);
  assert.equal((await call("/me", "GET", a.token)).shops.length, 2);
});
test("Demo får egna kopior, teman och valuta", async () => {
  const a = await call("/auth/demo", "POST", null, {}, 201),
    b = await call("/auth/demo", "POST", null, {}, 201);
  assert.equal(a.shops.length, 2);
  assert.notEqual(a.shops[0].theme, a.shops[1].theme);
  await call(shopPath(a), "GET", b.token, undefined, 404);
  assert.notEqual(
    (await call(shopPath(a), "GET", a.token)).inventory[0].id,
    (await call(shopPath(b), "GET", b.token)).inventory[0].id,
  );
});
test("Inventory, noll i lager, tillverkningsmål, försäljning och arkivering", async () => {
  const a = await register("Maker", "maker@example.test"),
    p = shopPath(a),
    t = a.token;
  let s = await call(p, "GET", t);
  const product = {
    name: "Blå",
    group: "Potion",
    categoryId: s.categories[0].id,
    makerId: s.makers[0].id,
    quantity: 0,
    goal: 10,
    image: "",
    priceCents: 8500,
  };
  s = await call(p + "/inventory", "POST", t, product);
  const item = s.inventory[0];
  assert.equal(item.quantity, 0);
  assert.equal(item.goal, 10);
  assert.equal(item.image, "");
  s = await call(p + "/inventory/" + item.id + "/adjust", "POST", t, {
    delta: 2,
  });
  assert.equal(s.inventory[0].quantity, 2);
  await call(
    p + "/inventory/" + item.id,
    "PATCH",
    t,
    { ...product, expectedQuantity: 0 },
    409,
  );
  const sale = {
    inventoryId: item.id,
    quantity: 1,
    priceCents: 8500,
    makerId: s.makers[0].id,
    paymentId: s.payments[0].id,
  };
  await call(p + "/sales", "POST", t, { ...sale, quantity: 3 }, 409);
  s = await call(p + "/sales", "POST", t, sale);
  assert.equal(s.inventory[0].quantity, 1);
  assert.equal(s.sales[0].group, "Potion");
  await call(p + "/inventory/" + item.id, "DELETE", t, undefined, 409);
  s = await call(p + "/sales/" + s.sales[0].id, "DELETE", t);
  assert.equal(s.inventory[0].quantity, 2);
  s = await call(p + "/sales", "POST", t, sale);
  s = await call(p + "/archives", "POST", t, {
    name: "Winter Market",
    date: "2026-12-31",
  });
  assert.equal(s.inventory[0].quantity, 1);
  assert.equal(s.sales.length, 0);
  assert.equal(s.archives[0].sales[0].group, "Potion");
  let next = {
    ...s,
    name: "New name",
    theme: "rose",
    makers: s.makers.map((m) => ({ ...m, name: "New Maker" })),
  };
  s = await call(p + "/settings", "PATCH", t, next);
  assert.equal(s.theme, "rose");
  assert.equal(s.inventory[0].makerId, item.makerId);
  assert.equal(s.archives[0].sales[0].maker, "Maker");
  await call(p + "/settings", "PATCH", t, { ...s, currency: "EUR" }, 400);
});
test("Medlemskap, ägarinställningar, kalender och commissions", async () => {
  const a = await register("Owner", "owner@example.test"),
    b = await register("Member", "member@example.test"),
    p = shopPath(a),
    t = a.token;
  let s = await call(p + "/members", "POST", t, {
    email: "member@example.test",
  });
  assert.equal(s.members.length, 2);
  assert.equal((await call(p, "GET", b.token)).role, "member");
  await call(p + "/settings", "PATCH", b.token, s, 403);
  s = await call(p + "/events", "POST", b.token, {
    name: "Art Market",
    date: "2027-02-26",
    location: "Göteborg",
  });
  assert.equal(s.events[0].date, "2027-02-26");
  s = await call(p + "/tasks", "POST", t, {
    name: "Packa",
    date: "2027-02-26",
    makerId: s.makers[0].id,
  });
  s = await call(p + "/tasks/" + s.tasks[0].id, "PATCH", b.token, {
    done: true,
  });
  assert.equal(s.tasks[0].done, true);
  s = await call(p + "/commissions", "POST", t, {
    name: "Bunny",
    priceCents: 15000,
    makerId: s.makers[0].id,
  });
  let c = s.commissions[0];
  await call(
    p + "/commissions/" + c.id,
    "PATCH",
    t,
    { status: "archived" },
    400,
  );
  await call(p + "/commissions/" + c.id, "PATCH", t, { status: "done" });
  s = await call(p + "/commissions/" + c.id, "PATCH", t, {
    status: "archived",
  });
  assert.equal(s.commissions[0].status, "archived");
  await call(p + "/members/" + b.user.id, "DELETE", t);
  await call(p, "GET", b.token, undefined, 404);
});

test("Registrering utan butik och onboarding med anpassad mall", async () => {
  const a = await call(
    "/auth/register",
    "POST",
    null,
    {
      name: "Creator",
      email: "onboarding@example.test",
      password: "test-password",
    },
    201,
  );
  assert.deepEqual(a.shops, []);
  assert.deepEqual((await call("/me", "GET", a.token)).shops, []);
  const modules = {
    sales: false,
    inventory: false,
    production: false,
    calendar: true,
    commissions: true,
    history: false,
    expenses: false,
    analytics: false,
  };
  const input = {
    name: "Illustration Studio",
    currency: "EUR",
    theme: "lavender",
    template: "commissions",
    modules,
  };
  await call("/shops", "POST", a.token, { ...input, template: "unknown" }, 400);
  await call(
    "/shops",
    "POST",
    a.token,
    { ...input, modules: { ...modules, production: true } },
    400,
  );
  await call(
    "/shops",
    "POST",
    a.token,
    { ...input, modules: { ...modules, calendar: "true" } },
    400,
  );
  const created = await call("/shops", "POST", a.token, input, 201);
  assert.equal(created.template, "commissions");
  assert.equal(created.theme, "lavender");
  assert.deepEqual(created.modules, modules);
  assert.deepEqual(
    created.categories.map((c) => c.name),
    ["Digital", "Traditional", "Custom orders"],
  );
  assert.deepEqual(created.inventory, []);
  assert.deepEqual(created.sales, []);
  assert.deepEqual(
    (await call("/me", "GET", a.token)).shops.map((s) => s.id),
    [created.id],
  );
  const p = "/shops/" + created.id;
  await call(p + "/sales", "POST", a.token, {}, 403);
  await call(p + "/inventory", "POST", a.token, {}, 403);
  await call(
    p + "/commissions",
    "POST",
    a.token,
    { name: "Portrait", priceCents: 1200 },
    200,
  );
  const custom = await call(
    "/shops",
    "POST",
    a.token,
    { name: "Blank", template: "custom" },
    201,
  );
  assert.equal(custom.categories.length, 0);
  assert.ok(Object.values(custom.modules).every((v) => v === false));
  assert.deepEqual((await call(p, "GET", a.token)).modules, modules);
});

test("Modul- och dashboardinställningar är separata och bevarar data", async () => {
  const a = await register("Toggle", "toggle@example.test"),
    b = await register("Visitor", "visitor@example.test"),
    p = shopPath(a),
    t = a.token;
  let s = await call(p, "GET", t);
  s = await call(p + "/inventory", "POST", t, {
    name: "Charm",
    priceCents: 500,
    quantity: 3,
    goal: 8,
  });
  const item = s.inventory[0];
  s = await call(p + "/members", "POST", t, { email: "visitor@example.test" });
  const disabled = {
    ...s.modules,
    production: false,
    calendar: false,
    commissions: false,
  };
  const dashboard = { ...s.dashboard, sales: false };
  await call(
    p + "/settings",
    "PATCH",
    b.token,
    { ...s, modules: disabled },
    403,
  );
  await call(
    p + "/settings",
    "PATCH",
    t,
    { ...s, dashboard: { sales: false } },
    400,
  );
  s = await call(p + "/settings", "PATCH", t, {
    ...s,
    modules: disabled,
    dashboard,
  });
  assert.equal(s.dashboard.sales, false);
  assert.equal(s.modules.sales, true); // Att dölja ett kort stänger inte av modulen.
  assert.equal(s.inventory[0].goal, 8);
  await call(
    p + "/inventory/" + item.id,
    "PATCH",
    t,
    { ...item, goal: 10, expectedQuantity: 3 },
    403,
  );
  s = await call(p + "/inventory/" + item.id, "PATCH", t, {
    ...item,
    name: "New Charm",
    expectedQuantity: 3,
  });
  assert.equal(s.inventory[0].goal, 8);
  await call(p + "/events", "POST", t, {}, 403);
  await call(p + "/tasks", "POST", b.token, {}, 403);
  await call(p + "/commissions", "POST", t, {}, 403);
  s = await call(p + "/settings", "PATCH", t, {
    ...s,
    modules: { ...disabled, inventory: false },
  });
  await call(
    p + "/inventory/" + item.id + "/adjust",
    "POST",
    t,
    { delta: 1 },
    403,
  );
  const sale = {
    name: "Charm",
    inventoryId: item.id,
    quantity: 1,
    priceCents: 500,
    makerId: s.makers[0].id,
    paymentId: s.payments[0].id,
  };
  await call(p + "/sales", "POST", t, sale, 403);
  s = await call(p + "/sales", "POST", t, { ...sale, inventoryId: null });
  assert.equal(s.sales.length, 1);
  s = await call(p + "/settings", "PATCH", t, {
    ...s,
    modules: { ...s.modules, inventory: true, production: true },
  });
  assert.equal(s.inventory[0].goal, 8);
  assert.equal(s.inventory[0].name, "New Charm");
  assert.equal(s.inventory[0].quantity, 3);
  assert.equal(s.sales.length, 1);
});

test("Språk är engelska som standard, valbart vid registrering och personligt per konto", async () => {
  const owner = await call(
    "/auth/register",
    "POST",
    null,
    {
      name: "Language owner",
      email: "language-owner@example.test",
      password: "test-password",
      shopName: "Shared shop",
    },
    201,
  );
  const member = await call(
    "/auth/register",
    "POST",
    null,
    {
      name: "Language member",
      email: "language-member@example.test",
      password: "test-password",
      language: "sv",
    },
    201,
  );
  assert.equal(owner.user.language, "en");
  assert.equal(member.user.language, "sv");
  await call(
    "/auth/register",
    "POST",
    null,
    {
      name: "Invalid language",
      email: "invalid-language@example.test",
      password: "test-password",
      language: "xx",
    },
    400,
  );
  const p = shopPath(owner);
  let shop = await call(p + "/members", "POST", owner.token, {
    email: member.user.email,
  });
  assert.equal(shop.payments[1].name, "Card");
  await call("/me/language", "PATCH", null, { language: "sv" }, 401);
  await call("/me/language", "PATCH", owner.token, { language: "xx" }, 400);
  await call("/me/language", "PATCH", owner.token, {}, 400);
  const changed = await call("/me/language", "PATCH", owner.token, {
    language: "sv",
    userId: member.user.id,
  });
  assert.equal(changed.user.id, owner.user.id);
  assert.equal(changed.user.language, "sv");
  const memberChanged = await call("/me/language", "PATCH", member.token, {
    language: "en",
  });
  assert.equal(memberChanged.user.language, "en");
  const relogin = await call("/auth/login", "POST", null, {
    email: owner.user.email,
    password: "test-password",
    language: "en",
  });
  assert.equal(relogin.user.language, "sv");
  assert.equal((await call("/me", "GET", relogin.token)).user.language, "sv");
  assert.equal((await call("/me", "GET", member.token)).user.language, "en");
  // Delad butiksdata döps aldrig om när någon ändrar sitt kontospråk.
  const after = await call(p, "GET", member.token);
  assert.deepEqual(after.payments, shop.payments);
  assert.deepEqual(after.categories, shop.categories);
  const created = await call(
    "/shops",
    "POST",
    relogin.token,
    {
      name: "Svensk butik",
      template: "commissions",
    },
    201,
  );
  assert.deepEqual(
    created.categories.map((c) => c.name),
    ["Digitalt", "Traditionellt", "Specialbeställningar"],
  );
  const demo = await call("/auth/demo", "POST", null, {}, 201);
  assert.equal(demo.user.language, "en");
  const swedishDemo = await call(
    "/auth/demo",
    "POST",
    null,
    { language: "sv" },
    201,
  );
  assert.equal(swedishDemo.user.language, "sv");
});

test("Konventbudget, utgifter och försäljning är kopplade även efter arkivering", async () => {
  const a = await register("Finance", "finance@example.test"),
    b = await register("Other", "finance-other@example.test"),
    p = shopPath(a),
    t = a.token;
  let s = await call(p, "GET", t);
  assert.equal(s.modules.expenses, true);
  assert.equal(s.modules.analytics, true);
  assert.deepEqual(s.expenses, []);
  s = await call(p + "/events", "POST", t, {
    name: "Weekend Market",
    date: "2027-03-20",
  });
  const event = s.events[0];
  s = await call(p + "/events", "POST", t, {
    name: "Second Market",
    date: "2027-04-20",
  });
  const otherEvent = s.events[1];
  await call(
    p + "/budgets/" + event.id,
    "PATCH",
    b.token,
    { budgetCents: 50000 },
    404,
  );
  await call(p + "/budgets/" + event.id, "PATCH", t, { budgetCents: -1 }, 400);
  s = await call(p + "/budgets/" + event.id, "PATCH", t, {
    budgetCents: 50000,
  });
  assert.equal(s.events[0].budgetCents, 50000);
  await call(p + "/settings", "PATCH", t, { ...s, currency: "EUR" }, 400);
  const input = {
    name: "Table",
    category: "table",
    amountCents: 18000,
    date: "2027-03-18",
    eventId: event.id,
    note: "Paid",
  };
  await call(p + "/expenses", "POST", t, { ...input, eventId: "unknown" }, 404);
  await call(
    p + "/expenses",
    "POST",
    t,
    { ...input, category: "unknown" },
    400,
  );
  await call(p + "/expenses", "POST", t, { ...input, amountCents: 0 }, 400);
  await call(p + "/expenses", "POST", t, { ...input, amountCents: 1.5 }, 400);
  await call(p + "/expenses", "POST", t, { ...input, date: "2027-02-30" }, 400);
  s = await call(p + "/expenses", "POST", t, input);
  const expense = s.expenses[0];
  assert.equal(expense.eventId, event.id);
  s = await call(p + "/expenses/" + expense.id, "PATCH", t, {
    ...input,
    amountCents: 20000,
  });
  assert.equal(s.expenses[0].amountCents, 20000);
  await call(p + "/events/" + event.id, "DELETE", t, undefined, 409);
  await call(p + "/expenses/" + expense.id, "DELETE", b.token, undefined, 404);
  s = await call(p + "/active-event", "PATCH", t, { eventId: event.id });
  s = await call(p + "/sales", "POST", t, {
    name: "Print",
    priceCents: 12000,
    quantity: 3,
    makerId: s.makers[0].id,
    paymentId: s.payments[0].id,
  });
  const { financeSummary } = await import("../shared/finance.js");
  assert.deepEqual(financeSummary(s, event.id), {
    revenue: 36000,
    expenses: 20000,
    result: 16000,
    budget: 50000,
    budgetRemaining: 30000,
  });
  await call(
    p + "/archives",
    "POST",
    t,
    { name: "Archive", date: "2027-03-20", eventId: otherEvent.id },
    409,
  );
  s = await call(p + "/archives", "POST", t, {
    name: "Archive",
    date: "2027-03-20",
    eventId: event.id,
  });
  assert.equal(s.archives[0].eventId, event.id);
  assert.equal(s.sales.length, 0);
  s = await call(p + "/events/" + event.id, "PATCH", t, {
    name: "Renamed Market",
    date: "2027-03-21",
    location: "Gothenburg",
    budgetCents: 0,
  });
  assert.equal(s.events[0].name, "Renamed Market");
  assert.equal(s.events[0].budgetCents, 50000);
  assert.equal(s.archives[0].name, "Archive");
  assert.equal(s.archives[0].eventId, event.id);
  assert.equal(financeSummary(s, event.id).revenue, 36000);
  assert.equal(financeSummary(s).revenue, 36000);
  assert.equal(financeSummary(s, otherEvent.id).revenue, 0);
  s = await call(p + "/settings", "PATCH", t, {
    ...s,
    modules: { ...s.modules, expenses: false, analytics: false },
  });
  await call(p + "/expenses/" + expense.id, "DELETE", t, undefined, 403);
  await call(p + "/budgets/" + event.id, "PATCH", t, { budgetCents: 0 }, 403);
  assert.equal(s.expenses.length, 1);
  s = await call(p + "/settings", "PATCH", t, {
    ...s,
    modules: { ...s.modules, expenses: true, analytics: true },
  });
  s = await call(p + "/expenses/" + expense.id, "DELETE", t);
  assert.equal(s.expenses.length, 0);
  s = await call(p + "/budgets/" + event.id, "PATCH", t, { budgetCents: null });
  assert.equal(s.events[0].budgetCents, null);
  // Arkivlänken är fortfarande skyddad även när budget och utgifter tagits bort.
  await call(p + "/events/" + event.id, "DELETE", t, undefined, 409);
  s = await call(p + "/events/" + otherEvent.id, "DELETE", t);
  assert.equal(s.events.length, 1);
});

test("Finansdata tillhör butiken, budget noll är giltig och utgifter utan konvent fungerar", async () => {
  const a = await register("Expense", "expense@example.test"),
    b = await register("Member finance", "member-finance@example.test"),
    p = shopPath(a),
    t = a.token;
  let s = await call(p + "/members", "POST", t, { email: b.user.email });
  s = await call(p + "/expenses", "POST", b.token, {
    name: "General packaging",
    category: "packaging",
    amountCents: 800,
    date: "2027-03-20",
    eventId: null,
  });
  assert.equal(s.expenses[0].eventId, null);
  assert.equal((await call(shopPath(b), "GET", b.token)).expenses.length, 0);
  await call(p + "/settings", "PATCH", t, { ...s, currency: "USD" }, 400);
  s = await call(p + "/expenses/" + s.expenses[0].id, "DELETE", b.token);
  s = await call(p + "/events", "POST", t, {
    name: "Zero budget",
    date: "2027-03-25",
  });
  s = await call(p + "/budgets/" + s.events[0].id, "PATCH", b.token, {
    budgetCents: 0,
  });
  assert.equal(s.events[0].budgetCents, 0);
  await call(p + "/settings", "PATCH", t, { ...s, currency: "USD" }, 400);
  s = await call(p + "/budgets/" + s.events[0].id, "PATCH", t, {
    budgetCents: null,
  });
  s = await call(p + "/settings", "PATCH", t, { ...s, currency: "USD" });
  assert.equal(s.currency, "USD");
});

test("Widgetlayout sparas per butik, valideras atomärt och kan bara ändras av ägaren", async () => {
  const a = await register("Widgets", "widgets@example.test"),
    b = await register("Widget member", "widget-member@example.test"),
    p = shopPath(a),
    t = a.token;
  let s = await call(p, "GET", t);
  const original = s.dashboardLayout;
  assert.ok(original.length > 0);
  assert.equal(original[0].id, "inventory");
  const layout = [
    { id: "history", size: "large" },
    ...original
      .filter((item) => item.id !== "history")
      .map((item) =>
        item.id === "sales" ? { ...item, size: "medium" } : item,
      ),
  ];
  const dashboard = {
    ...s.dashboard,
    production: false,
    productionPlan: true,
    calendar: false,
  };
  const update = { dashboard, dashboardLayout: layout };
  await call(p + "/dashboard", "PATCH", null, update, 401);
  await call(p + "/dashboard", "PATCH", b.token, update, 404);
  s = await call(p + "/members", "POST", t, { email: b.user.email });
  await call(p + "/dashboard", "PATCH", b.token, update, 403);
  await call(
    p + "/dashboard",
    "PATCH",
    t,
    { ...update, dashboardLayout: layout.slice(1) },
    400,
  );
  await call(
    p + "/dashboard",
    "PATCH",
    t,
    {
      ...update,
      dashboardLayout: layout.map((item, i) => (i === 1 ? layout[0] : item)),
    },
    400,
  );
  await call(
    p + "/dashboard",
    "PATCH",
    t,
    {
      ...update,
      dashboardLayout: layout.map((item) =>
        item.id === "calendar" ? { ...item, size: "small" } : item,
      ),
    },
    400,
  );
  await call(
    p + "/dashboard",
    "PATCH",
    t,
    {
      ...update,
      dashboardLayout: layout.map((item) =>
        item.id === "calendar" ? { ...item, id: "unknown" } : item,
      ),
    },
    400,
  );
  await call(
    p + "/dashboard",
    "PATCH",
    t,
    { ...update, dashboard: { sales: false } },
    400,
  );
  const unchanged = await call(p, "GET", t);
  assert.deepEqual(unchanged.dashboardLayout, original);
  assert.equal(unchanged.dashboard.production, true);
  s = await call(p + "/dashboard", "PATCH", t, update);
  assert.deepEqual(s.dashboardLayout, layout);
  assert.deepEqual(s.dashboard, dashboard);
  const member = await call(p, "GET", b.token);
  assert.deepEqual(member.dashboardLayout, layout);
  assert.deepEqual(member.dashboard, dashboard);
  s = await call(p + "/settings", "PATCH", t, {
    ...s,
    theme: "rose",
    modules: { ...s.modules, inventory: false, production: false },
  });
  assert.deepEqual(s.dashboardLayout, layout);
  assert.deepEqual(s.dashboard, dashboard);
  assert.equal(
    (await call(shopPath(b), "GET", b.token)).dashboardLayout[0].id,
    "inventory",
  );
  s = await call(p + "/settings", "PATCH", t, {
    ...s,
    modules: { ...s.modules, inventory: true, production: true },
    dashboard: { ...s.dashboard, calendar: true },
  });
  assert.deepEqual(s.dashboardLayout, layout);
  assert.equal(s.dashboard.production, false);
  assert.equal(s.dashboard.productionPlan, true);
  const reset = await call(p + "/dashboard", "PATCH", t, {
    dashboard: Object.fromEntries(
      Object.keys(s.dashboard).map((key) => [key, true]),
    ),
    dashboardLayout: original,
  });
  assert.deepEqual(reset.dashboardLayout, original);
});

test("CSV-import är atomär, validerar dubbletter och tillhör rätt butik", async () => {
  const a = await register("Import", "csv-import@example.test"),
    b = await register("Other", "csv-other@example.test"),
    p = shopPath(a),
    t = a.token;
  let s = await call(p, "GET", t);
  const csv =
    "produktnamn;pris;antal;maker\nSticker;25,50;4;" +
    s.makers[0].name +
    "\nPrint;99;3;" +
    s.makers[0].name;
  await call(p + "/inventory/import", "POST", b.token, { csv }, 404);
  await call(
    p + "/inventory/import",
    "POST",
    t,
    { csv: csv + "\nBad;-1;3;" },
    400,
  );
  assert.equal((await call(p, "GET", t)).inventory.length, 0);
  s = await call(p + "/inventory/import", "POST", t, { csv });
  assert.equal(s.inventory.length, 2);
  assert.equal(s.inventory[0].priceCents, 2550);
  assert.equal(s.inventory[1].quantity, 3);
  assert.equal(s.inventory[0].makerId, s.makers[0].id);
  await call(p + "/inventory/import", "POST", t, { csv }, 400);
  assert.equal((await call(p, "GET", t)).inventory.length, 2);
  assert.equal((await call(shopPath(b), "GET", b.token)).inventory.length, 0);
});

test("Snabbkassa sparar hela köpet en gång, bevarar försäljningstid och skyddar konventomgången", async () => {
  const a = await register("Checkout", "checkout@example.test"),
    b = await register("Other", "checkout-other@example.test"),
    p = shopPath(a),
    t = a.token;
  let s = await call(p, "GET", t);
  s = await call(p + "/inventory/import", "POST", t, {
    csv: "name,price,quantity\nSticker,25,5\nPrint,90,2",
  });
  const [sticker, print] = s.inventory;
  const line = (product, quantity) => ({
    inventoryId: product.id,
    quantity,
    priceCents: product.priceCents,
    makerId: s.makers[0].id,
  });
  const body = {
    clientId: "11111111-1111-4111-8111-111111111111",
    roundId: s.salesRoundId,
    eventId: s.activeEventId,
    currency: s.currency,
    soldAt: "2026-12-30T12:00:00.000Z",
    paymentId: s.payments[0].id,
    lines: [line(sticker, 2), line(print, 1)],
  };
  await call(p + "/sales/checkout", "POST", b.token, body, 404);
  // Samma produkt kan finnas flera gånger i en manipulerad request. Summera lagersaldot först.
  await call(
    p + "/sales/checkout",
    "POST",
    t,
    { ...body, lines: [line(sticker, 3), line(sticker, 3)] },
    409,
  );
  await call(
    p + "/sales/checkout",
    "POST",
    t,
    { ...body, lines: [line(sticker, 1), line(print, 9)] },
    409,
  );
  let unchanged = await call(p, "GET", t);
  assert.equal(unchanged.inventory[0].quantity, 5);
  assert.equal(unchanged.sales.length, 0);
  s = await call(p + "/sales/checkout", "POST", t, body);
  assert.equal(s.checkoutConfirmedId, body.clientId);
  assert.equal(s.checkoutReceipts, undefined);
  assert.equal(s.sales.length, 2);
  assert.equal(s.sales[0].checkoutId, s.sales[1].checkoutId);
  assert.equal(s.sales[0].date, body.soldAt);
  assert.equal(s.inventory[0].quantity, 3);
  assert.equal(s.inventory[1].quantity, 1);
  // Simulerar uteblivet svar/synkning igen.
  s = await call(p + "/sales/checkout", "POST", t, body);
  assert.equal(s.sales.length, 2);
  assert.equal(s.inventory[0].quantity, 3);
  await call(
    p + "/sales/checkout",
    "POST",
    t,
    { ...body, lines: [line(sticker, 1)] },
    409,
  );
  s = await call(p + "/archives", "POST", t, {
    name: "Convention",
    date: "2026-12-30",
  });
  assert.notEqual(s.salesRoundId, body.roundId);
  // Ett redan sparat köp kan bekräftas även om det nu har arkiverats.
  s = await call(p + "/sales/checkout", "POST", t, body);
  assert.equal(s.checkoutConfirmedId, body.clientId);
  assert.equal(s.sales.length, 0);
  assert.equal(s.archives[0].sales.length, 2);
  // Ett nytt fördröjt köp från den gamla omgången får inte hamna i den nya.
  await call(
    p + "/sales/checkout",
    "POST",
    t,
    { ...body, clientId: "22222222-2222-4222-8222-222222222222" },
    409,
  );
  assert.equal((await call(p, "GET", t)).inventory[0].quantity, 3);
});
