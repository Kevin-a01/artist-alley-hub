import express from "express";
import { checkout } from "./checkout.js";
import { previewInventoryCsv } from "../shared/inventoryCsv.js";
import { moduleEnabled } from "../shared/workspace.js";
import {
  createStore,
  id,
  fail,
  string,
  integer,
  price,
  date,
  timestamp,
  memberOf,
  getItem,
  inventoryInput,
  saleInput,
  updateSettings,
  updateDashboard,
  expenseInput,
} from "./store.js";

export function createApp(store = createStore()) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "2mb" }));
  const api = express.Router();
  const body = (req) => req.body ?? {};
  const data = (req, res) => res.json(store.view(req.shop, req.role));
  api.get("/health", (_req, res) =>
    res.json({ ok: true, mode: "in-memory-demo" }),
  );
  api.post("/auth/register", (req, res) =>
    res.status(201).json(store.register(body(req))),
  );
  api.post("/auth/demo", (req, res) =>
    res.status(201).json(store.demo(body(req))),
  );
  api.post("/auth/login", (req, res) => res.json(store.login(body(req))));

  api.use((req, _res, next) => {
    const token = (req.get("Authorization") ?? "").match(
      /^Bearer ([a-f0-9]{64})$/,
    )?.[1];
    req.user = store.authenticate(token);
    req.token = token;
    next();
  });
  api.get("/me", (req, res) =>
    res.json({
      user: store.safeUser(req.user),
      shops: store.myShops(req.user),
    }),
  );
  api.patch("/me/language", (req, res) =>
    res.json({ user: store.updateLanguage(req.user, body(req).language) }),
  );
  api.post("/auth/logout", (req, res) => {
    store.sessions.delete(req.token);
    res.json({ ok: true });
  });
  // Billing är ett kontoärende, inte en butiksåtgärd. Ingen riktig betalning i demo-API:t.
  api.get("/billing", (req, res) =>
    res.json({ billing: store.billingFor(req.user) }),
  );
  api.post("/billing/demo", (req, res) =>
    res.json({
      user: store.demoBilling(req.user, body(req)),
      shops: store.myShops(req.user),
    }),
  );
  api.post("/shops", (req, res) =>
    res.status(201).json(store.createShop(req.user, body(req))),
  );

  // Alla följande routes måste passera denna kontroll, oavsett vad klienten skickar.
  const shop = express.Router({ mergeParams: true });
  api.use(
    "/shops/:shopId",
    (req, _res, next) => {
      Object.assign(req, store.access(req.user, req.params.shopId));
      next();
    },
    shop,
  );
  shop.get("/", data);
  // Servern (inte React) avgör om ägarens abonnemang ger skrivbehörighet.
  // Medlemmar delar ägarens åtkomst; läsning och export är inte låsta.
  shop.use((req, _res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method))
      store.requireWrite(store.shopBilling(req.shop));
    next();
  });
  function owner(req, _res, next) {
    if (req.role !== "owner")
      fail("Endast butiksägaren kan ändra inställningar.", 403);
    next();
  }
  shop.patch("/settings", owner, (req, res) => {
    updateSettings(req.shop, body(req));
    data(req, res);
  });
  shop.patch("/dashboard", owner, (req, res) => {
    updateDashboard(req.shop, body(req));
    data(req, res);
  });
  shop.post("/members", owner, (req, res) => {
    store.addMember(req.shop, body(req));
    data(req, res);
  });
  shop.delete("/members/:id", owner, (req, res) => {
    if (
      !req.shop.members.some(
        (m) => m.userId === req.params.id && m.role === "member",
      )
    )
      fail("Medlemmen kan inte tas bort.");
    req.shop.members = req.shop.members.filter(
      (m) => m.userId !== req.params.id,
    );
    data(req, res);
  });

  // Medlemskap kontrolleras först. Därefter spärras ändringar i avstängda moduler.
  // Historik är skrivskyddad i sig; arkivering hör till försäljning.
  for (const [module, paths] of [
    ["inventory", ["/inventory"]],
    ["sales", ["/sales", "/archives", "/active-event"]],
    ["calendar", ["/events", "/tasks", "/active-event"]],
    ["commissions", ["/commissions"]],
    ["expenses", ["/expenses", "/budgets"]],
  ]) {
    shop.use(paths, (req, _res, next) => {
      if (!moduleEnabled(req.shop, module))
        fail("Funktionen är avstängd.", 403);
      next();
    });
  }

  shop.post("/inventory", (req, res) => {
    req.shop.inventory.push({
      id: id(),
      ...inventoryInput(req.shop, body(req)),
    });
    data(req, res);
  });
  shop.post("/inventory/import", (req, res) => {
    const preview = previewInventoryCsv(body(req).csv, req.shop);
    if (preview.errors.length || !preview.rows.length)
      fail("CSV-filen innehåller fel. Kontrollera förhandsgranskningen.");
    const products = preview.rows.map((row) => ({
      id: id(),
      ...inventoryInput(req.shop, row),
    }));
    req.shop.inventory.push(...products);
    data(req, res);
  });
  shop.patch("/inventory/:id", (req, res) => {
    const product = getItem(req.shop.inventory, req.params.id);
    const values = inventoryInput(req.shop, body(req), product);
    if (body(req).expectedQuantity !== product.quantity)
      fail("Lagersaldot har ändrats. Öppna produkten igen.", 409);
    Object.assign(product, values);
    data(req, res);
  });
  shop.post("/inventory/:id/adjust", (req, res) => {
    const product = getItem(req.shop.inventory, req.params.id);
    const delta = integer(body(req).delta, "Ändring", -1000000, 1000000);
    product.quantity = integer(product.quantity + delta, "Nytt lagerantal");
    data(req, res);
  });
  shop.delete("/inventory/:id", (req, res) => {
    getItem(req.shop.inventory, req.params.id);
    if (req.shop.sales.some((s) => s.inventoryId === req.params.id))
      fail(
        "Arkivera eller ångra aktiva försäljningar för produkten först.",
        409,
      );
    req.shop.inventory = req.shop.inventory.filter(
      (item) => item.id !== req.params.id,
    );
    data(req, res);
  });

  shop.post("/sales", (req, res) => {
    const { sale, product } = saleInput(req.shop, body(req));
    // I framtida PostgreSQL-version görs båda operationerna i en transaktion.
    if (product) product.quantity -= sale.quantity;
    req.shop.sales.unshift(sale);
    data(req, res);
  });
  shop.post("/sales/checkout", (req, res) => {
    checkout(req.shop, req.user.id, body(req));
    // Klienten får ett uttryckligt kvitto och raderar först då sin lokala köpost.
    res.json({
      ...store.view(req.shop, req.role),
      checkoutConfirmedId: body(req).clientId,
    });
  });
  shop.delete("/sales/:id", (req, res) => {
    const sale = getItem(req.shop.sales, req.params.id);
    if (sale.inventoryId) {
      const item = getItem(req.shop.inventory, sale.inventoryId);
      item.quantity = integer(
        item.quantity + sale.quantity,
        "Återställt lagersaldo",
      );
    }
    req.shop.sales = req.shop.sales.filter((item) => item.id !== sale.id);
    data(req, res);
  });
  shop.patch("/active-event", (req, res) => {
    const eventId = body(req).eventId || null;
    if (eventId) getItem(req.shop.events, eventId);
    if (req.shop.sales.length && eventId !== req.shop.activeEventId)
      fail("Arkivera den aktiva försäljningen innan du byter konvent.", 409);
    if (req.shop.activeEventId !== eventId) req.shop.salesRoundId = id();
    req.shop.activeEventId = eventId;
    data(req, res);
  });
  shop.post("/archives", (req, res) => {
    if (!req.shop.sales.length)
      fail("Det finns inga försäljningar att arkivera.");
    // Om ett konvent redan är aktivt får arkivering inte flytta försäljningen till ett annat.
    const eventId =
      body(req).eventId === undefined
        ? req.shop.activeEventId
        : body(req).eventId === ""
          ? null
          : body(req).eventId;
    if (eventId !== null) getItem(req.shop.events, eventId);
    if (req.shop.activeEventId && eventId !== req.shop.activeEventId)
      fail("Arkivet måste kopplas till det aktiva konventet.", 409);
    const archive = {
      id: id(),
      eventId,
      name: string(body(req).name, "Konvent eller tillfälle"),
      date: date(body(req).date),
      currency: req.shop.currency,
      sales: req.shop.sales.map((item) => ({ ...item })),
    };
    req.shop.archives.unshift(archive);
    req.shop.sales = [];
    req.shop.activeEventId = null;
    req.shop.salesRoundId = id();
    data(req, res);
  });

  function eventInput(input) {
    return {
      name: string(input.name, "Eventnamn"),
      date: date(input.date),
      location: string(input.location ?? "", "Plats", 120, true),
      description: string(input.description ?? "", "Beskrivning", 500, true),
    };
  }
  shop.post("/events", (req, res) => {
    req.shop.events.push({
      id: id(),
      ...eventInput(body(req)),
      budgetCents: null,
    });
    data(req, res);
  });
  shop.patch("/events/:id", (req, res) => {
    // ID, budget och ekonomiska länkar behålls när namn eller datum ändras.
    const event = getItem(req.shop.events, req.params.id);
    Object.assign(event, eventInput(body(req)));
    data(req, res);
  });
  shop.delete("/events/:id", (req, res) => {
    const event = getItem(req.shop.events, req.params.id);
    // Ekonomiska länkar ska inte försvinna när man tar bort ett konvent.
    if (
      event.budgetCents != null ||
      req.shop.expenses.some((row) => row.eventId === event.id) ||
      req.shop.archives.some((archive) => archive.eventId === event.id)
    )
      fail(
        "Konventet har budget, utgifter eller arkiverad försäljning kopplad till sig.",
        409,
      );
    if (req.shop.activeEventId === req.params.id)
      fail("Avsluta den aktiva försäljningen först.");
    req.shop.events = req.shop.events.filter(
      (event) => event.id !== req.params.id,
    );
    data(req, res);
  });
  // Finance: endast butikens medlemmar och när modulen är aktiverad.
  shop.post("/expenses", (req, res) => {
    req.shop.expenses.unshift({
      id: id(),
      ...expenseInput(req.shop, body(req)),
    });
    data(req, res);
  });
  shop.patch("/expenses/:id", (req, res) => {
    const expense = getItem(req.shop.expenses, req.params.id);
    Object.assign(expense, expenseInput(req.shop, body(req)));
    data(req, res);
  });
  shop.delete("/expenses/:id", (req, res) => {
    const expense = getItem(req.shop.expenses, req.params.id);
    req.shop.expenses = req.shop.expenses.filter(
      (item) => item.id !== expense.id,
    );
    data(req, res);
  });
  shop.patch("/budgets/:eventId", (req, res) => {
    const event = getItem(req.shop.events, req.params.eventId);
    const value = body(req).budgetCents;
    // null rensar budgeten; 0 är en giltig uttrycklig budget.
    event.budgetCents = value === null ? null : price(value);
    data(req, res);
  });
  shop.post("/tasks", (req, res) => {
    const input = body(req);
    req.shop.tasks.push({
      id: id(),
      name: string(input.name, "Uppgift"),
      date: date(input.date),
      makerId: memberOf(req.shop.makers, input.makerId, "maker", true),
      done: false,
    });
    data(req, res);
  });
  shop.patch("/tasks/:id", (req, res) => {
    const task = getItem(req.shop.tasks, req.params.id);
    if (typeof body(req).done !== "boolean") fail("Ogiltig uppgift.");
    task.done = body(req).done;
    data(req, res);
  });
  shop.delete("/tasks/:id", (req, res) => {
    getItem(req.shop.tasks, req.params.id);
    req.shop.tasks = req.shop.tasks.filter((task) => task.id !== req.params.id);
    data(req, res);
  });

  function commissionInput(req) {
    const input = body(req);
    return {
      name: string(input.name, "Beställning"),
      details: string(input.details ?? "", "Beskrivning", 1000, true),
      priceCents: price(input.priceCents),
      makerId: memberOf(req.shop.makers, input.makerId, "maker", true),
    };
  }
  shop.post("/commissions", (req, res) => {
    req.shop.commissions.unshift({
      id: id(),
      ...commissionInput(req),
      status: "new",
      createdAt: timestamp(),
    });
    data(req, res);
  });
  shop.patch("/commissions/:id", (req, res) => {
    const item = getItem(req.shop.commissions, req.params.id);
    if (body(req).status !== undefined) {
      if (!["new", "working", "done", "archived"].includes(body(req).status))
        fail("Ogiltig status.");
      if (body(req).status === "archived" && item.status !== "done")
        fail("Markera beställningen som klar först.");
      item.status = body(req).status;
    } else {
      Object.assign(item, commissionInput(req));
    }
    data(req, res);
  });
  shop.delete("/commissions/:id", (req, res) => {
    getItem(req.shop.commissions, req.params.id);
    req.shop.commissions = req.shop.commissions.filter(
      (item) => item.id !== req.params.id,
    );
    data(req, res);
  });

  app.use("/api", api);
  app.use("/api", (_req, res) =>
    res.status(404).json({ error: "API-routen finns inte." }),
  );
  // Express 4 fångar synkrona route-fel. Inga interna fel eller hashvärden lämnas ut.
  app.use((err, _req, res, _next) => {
    const status = err.status ?? 500;
    if (status >= 500) console.error("API error", err.message);
    res.status(status).json({
      error: status >= 500 ? "Något gick fel i servern." : err.message,
    });
  });
  return app;
}
