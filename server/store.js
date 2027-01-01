import { billingSnapshot } from "../shared/billing.js";
import { newBilling, changeDemoBilling } from "./billing.js";
import {
  defaultDashboardLayout,
  isValidDashboardLayout,
  dashboardDraft,
} from "../shared/dashboard.js";
import { expenseCategories, hasFinancialRecords } from "../shared/finance.js";
import { defaultLanguage, isLanguage, translate } from "../shared/i18n.js";
// Testdata och enkel affärslogik. Varje butik är ett separat objekt i arbetsminnet.
import {
  randomUUID,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

import {
  templates,
  moduleOptions,
  dashboardOptions,
  defaultModules,
  defaultDashboard,
  moduleEnabled,
} from "../shared/workspace.js";

function validateLanguage(language = defaultLanguage) {
  if (!isLanguage(language)) fail("Ogiltigt språk.");
  return language;
}
export const themes = ["rose", "sage", "lavender", "ocean", "amber"];
export const currencies = ["SEK", "EUR", "USD", "GBP", "NOK", "DKK"];
export const id = () => randomUUID();
export function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}
export function string(value, label, max = 120, optional = false) {
  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (!optional && !value.trim())
  )
    fail(label + " är ogiltigt.");
  return value.trim();
}
export function integer(value, label, min = 0, max = 1000000) {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  )
    fail(label + " är ogiltigt.");
  return value;
}
export function price(value) {
  return integer(value, "Pris", 0, 100000000);
}
export function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    fail("Välj ett giltigt datum.");
  const day = new Date(value + "T12:00:00Z");
  if (Number.isNaN(+day) || day.toISOString().slice(0, 10) !== value)
    fail("Välj ett giltigt datum.");
  return value;
}
// Endast små bilder i demoläget. Ingen uppladdning till extern bildtjänst.
export function image(value = "") {
  if (value === "") return "";
  if (
    typeof value !== "string" ||
    value.length > 1500000 ||
    !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)
  )
    fail("Välj en PNG-, JPG- eller WebP-bild på högst 1 MB.");
  return value;
}
export function memberOf(options, selected, label, optional = false) {
  if (optional && (selected == null || selected === "")) return null;
  if (!options.some((option) => option.id === selected))
    fail("Välj " + label + ".");
  return selected;
}
export const labelOf = (options, selected) =>
  options.find((item) => item.id === selected)?.name ?? "—";
export function getItem(items, itemId) {
  const item = items.find((row) => row.id === itemId);
  if (!item) fail("Posten finns inte.", 404);
  return item;
}

const choices = (names) => names.map((name) => ({ id: id(), name }));
// Endast kända booleska inställningar accepteras; frontend är inte en säkerhetsgräns.
function flags(value, options, fallback) {
  if (value === undefined) return { ...fallback };
  const keys = options.map(([key]) => key);
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    keys.some((key) => typeof value[key] !== "boolean")
  )
    fail("Ogiltiga funktionsinställningar.");
  return Object.fromEntries(keys.map((key) => [key, value[key]]));
}
function validateModules(modules) {
  if (modules.production && !modules.inventory)
    fail("Tillverkningsmål kräver Inventory.");
  return modules;
}
export function newShop(
  name,
  owner,
  currency = "SEK",
  theme = "sage",
  options = {},
) {
  const tr = (value) => translate(owner.language ?? defaultLanguage, value);
  const template = templates.find(
    (item) => item.id === (options.template ?? "artist-alley"),
  );
  if (!template) fail("Välj en giltig butiksmall.");
  const modules = validateModules(
    flags(options.modules, moduleOptions, defaultModules(template)),
  );
  const dashboard = flags(
    options.dashboard,
    dashboardOptions,
    defaultDashboard(),
  );
  return {
    id: id(),
    name: string(name, "Butiksnamn"),
    description: "",
    logo: "",
    theme,
    currency,
    template: template.id,
    modules,
    dashboard,
    dashboardLayout: checkedDashboardLayout(
      options.dashboardLayout ?? defaultDashboardLayout(),
    ),
    members: [{ userId: owner.id, role: "owner" }],
    categories: choices(template.categories.map(tr)),
    makers: choices([owner.name]),
    payments: choices(
      (currency === "SEK"
        ? ["Swish", "Kort", "Kontant"]
        : ["Kort", "Kontant"]
      ).map(tr),
    ),
    inventory: [],
    sales: [],
    archives: [],
    expenses: [],
    events: [],
    tasks: [],
    commissions: [],
    activeEventId: null,
    salesRoundId: id(), // Byts vid konventbyte/arkivering; offline-köp kan aldrig hamna i fel omgång.
    checkoutReceipts: new Map(),
  };
}
const relativeDay = (offset) => {
  const now = new Date();
  now.setDate(now.getDate() + offset);
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
};
export const timestamp = () => new Date().toISOString();
function seedShop(owner, alternate = false) {
  const tr = (value) => translate(owner.language ?? defaultLanguage, value);
  const shop = newShop(
    alternate ? "Fern & Paper" : "Studio Mallow",
    owner,
    alternate ? "EUR" : "SEK",
    alternate ? "lavender" : "sage",
  );
  shop.description = alternate
    ? tr("Illustrationer och små pappersskatter")
    : tr("Små handgjorda skatter till Artist Alley");
  shop.makers = choices(alternate ? ["Alex"] : ["Moa", "Sam", "Moa & Sam"]);
  shop.payments = choices(
    alternate
      ? [tr("Kort"), tr("Kontant")]
      : ["Swish", tr("Kort"), tr("Kontant")],
  );
  const items = alternate
    ? [
        ["Botanical print", "Prints", 1600, 14, 20, ""],
        ["Forest sticker", "Stickers", 400, 26, 30, ""],
        ["Mini art card", "Prints", 600, 0, 10, ""],
      ]
    : [
        ["Cloud Bunny", "Plushies", 28000, 4, 12, "Cloud collection"],
        ["Bee Keychain", "Keychains", 8500, 8, 20, ""],
        ["Little Strawberry", "Plushies", 15000, 0, 10, "Garden friends"],
        ["Moon Sticker", "Stickers", 3500, 37, 40, ""],
        ["Botanical A5", "Prints", 12000, 15, null, ""],
        ["Flower Charm", "Keychains", 9500, 6, 12, "Garden friends"],
        ["Pastel sticker sheet", "Stickers", 6500, 22, null, ""],
        ["Pocket Frog", "Plushies", 18000, 3, 10, "Garden friends"],
      ];
  shop.inventory = items.map(
    ([name, category, priceCents, quantity, goal, group], i) => ({
      id: id(),
      name,
      categoryId: shop.categories.find((c) => c.name === category).id,
      makerId: shop.makers[i % (alternate ? 1 : 2)].id,
      priceCents,
      quantity,
      goal,
      group,
      image: "",
    }),
  );
  shop.events = [
    {
      id: id(),
      name: alternate ? "Spring Art Market" : tr("Artist Alley – Vårmarknad"),
      date: relativeDay(18),
      location: alternate ? "Malmö" : "Göteborg",
      description: tr("Bord, display och nya produkter."),
      budgetCents: alternate ? 16000 : 450000,
    },
    {
      id: id(),
      name: alternate ? "Illustration Fair" : tr("Sommarcon"),
      date: relativeDay(62),
      location: "Stockholm",
      description: tr("Förbered sortimentet."),
      budgetCents: null,
    },
  ];
  // Ett avslutat event gör det möjligt att prova ekonomi efter arkivering.
  const pastEvent = {
    id: id(),
    name: alternate ? "Winter Art Fair" : tr("Vintermarknaden"),
    date: relativeDay(-23),
    location: "Stockholm",
    description: "",
    budgetCents: alternate ? 12000 : 150000,
  };
  shop.events.push(pastEvent);
  shop.expenses = [
    {
      id: id(),
      name: tr("Bordshyra"),
      category: "table",
      amountCents: alternate ? 5000 : 55000,
      date: relativeDay(-25),
      eventId: pastEvent.id,
      note: "",
    },
    {
      id: id(),
      name: tr("Material"),
      category: "materials",
      amountCents: alternate ? 2500 : 38000,
      date: relativeDay(-24),
      eventId: pastEvent.id,
      note: "",
    },
    {
      id: id(),
      name: tr("Bordshyra"),
      category: "table",
      amountCents: alternate ? 6500 : 125000,
      date: relativeDay(-2),
      eventId: shop.events[0].id,
      note: "",
    },
    {
      id: id(),
      name: tr("Förpackning"),
      category: "packaging",
      amountCents: alternate ? 1200 : 16000,
      date: relativeDay(-3),
      eventId: null,
      note: "",
    },
  ];
  shop.tasks = [
    {
      id: id(),
      name: tr("Packa produkter"),
      date: shop.events[0].date,
      makerId: shop.makers[0].id,
      done: false,
    },
    {
      id: id(),
      name: tr("Skriv ut prislappar"),
      date: shop.events[0].date,
      makerId: shop.makers.at(-1).id,
      done: true,
    },
    {
      id: id(),
      name: tr("Kontrollera betalningar"),
      date: shop.events[0].date,
      makerId: null,
      done: false,
    },
  ];
  shop.commissions = [
    {
      id: id(),
      name: alternate
        ? tr("Personlig illustration")
        : tr("Specialbeställd kanin"),
      details: tr("Pastelltoner, enligt önskemål."),
      priceCents: alternate ? 4500 : 45000,
      makerId: shop.makers[0].id,
      status: "working",
      createdAt: timestamp(),
    },
    {
      id: id(),
      name: tr("Matchande nyckelringar"),
      details: tr("Två stycken."),
      priceCents: alternate ? 2200 : 22000,
      makerId: shop.makers[0].id,
      status: "new",
      createdAt: timestamp(),
    },
  ];
  // Historik innehåller snapshots; butikens framtida inställningar ändrar inte gamla försäljningar.
  const sold = shop.inventory.slice(0, 3).map((item, i) => ({
    id: id(),
    inventoryId: item.id,
    name: item.name,
    group: item.group,
    priceCents: item.priceCents,
    quantity: i + 2,
    maker: labelOf(shop.makers, item.makerId),
    payment: shop.payments[i % shop.payments.length].name,
    date: pastEvent.date + "T12:00:00Z",
  }));
  shop.archives = [
    {
      id: id(),
      name: pastEvent.name,
      date: pastEvent.date,
      eventId: pastEvent.id,
      currency: shop.currency,
      sales: sold,
    },
  ];
  return shop;
}

export function createStore({ clock = Date.now } = {}) {
  const users = new Map(),
    shops = new Map(),
    sessions = new Map();
  function passwordHash(password) {
    const salt = randomBytes(16).toString("hex");
    return { salt, hash: scryptSync(password, salt, 64).toString("hex") };
  }
  function account(name, email, password, language) {
    language = validateLanguage(language);
    name = string(name, "Namn", 80);
    email = string(email, "E-post", 150).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      fail("Ange en giltig e-postadress.");
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    )
      fail("Lösenordet behöver vara 8–128 tecken.");
    if ([...users.values()].some((user) => user.email === email))
      fail("E-postadressen används redan.", 409);
    const user = {
      id: id(),
      name,
      email,
      language,
      ...passwordHash(password),
      demo: false,
      billing: newBilling(clock()),
    };
    return user;
  }
  function register(body) {
    const user = account(body.name, body.email, body.password, body.language);
    // Nya konton skapar sin butik efter registrering i onboarding.
    // Äldre API-klienter kan fortfarande skicka shopName för en standardbutik.
    const shop =
      body.shopName === undefined
        ? null
        : makeShop(body.shopName, user, body.currency);
    users.set(user.id, user);
    if (shop) shops.set(shop.id, shop);
    return session(user);
  }
  function makeShop(
    name,
    user,
    currency = "SEK",
    theme = "sage",
    options = {},
  ) {
    if (!currencies.includes(currency) || !themes.includes(theme))
      fail("Kontrollera valuta och tema.");
    return newShop(name, user, currency, theme, options);
  }
  function demo(body = {}) {
    const language = validateLanguage(body.language);
    // Varje demoinloggning får egna kopior. Andra användare kan inte läsa eller ändra dem.
    const user = {
      id: id(),
      name: "Alex",
      email: "",
      demo: true,
      language,
      billing: newBilling(clock()),
    };
    users.set(user.id, user);
    for (const alternate of [false, true]) {
      const shop = seedShop(user, alternate);
      shops.set(shop.id, shop);
    }
    return session(user);
  }
  function login(body) {
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    const user = [...users.values()].find(
      (item) => !item.demo && item.email === email,
    );
    if (
      !user ||
      typeof body.password !== "string" ||
      body.password.length > 128 ||
      !timingSafeEqual(
        Buffer.from(user.hash, "hex"),
        scryptSync(body.password, user.salt, 64),
      )
    )
      fail("Fel e-postadress eller lösenord.", 401);
    return session(user);
  }
  function safeUser(user) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      demo: user.demo,
      language: user.language ?? defaultLanguage,
      billing: billingFor(user),
    };
  }
  function billingFor(user) {
    return billingSnapshot(user.billing, clock());
  }
  function shopBilling(shop) {
    const owner = users.get(
      shop.members.find((member) => member.role === "owner")?.userId,
    );
    if (!owner) fail("Butikens ägare finns inte.", 404);
    return billingFor(owner);
  }
  function demoBilling(user, body) {
    if (!changeDemoBilling(user, body.action, clock()))
      fail("Ogiltig abonnemangsåtgärd.", 400);
    return safeUser(user);
  }
  function requireWrite(billing) {
    if (!billing.canWrite)
      fail(
        "Provperioden eller abonnemanget har gått ut. Arbetsytan är skrivskyddad.",
        402,
      );
  }
  // Kontoinställningen tillhör den inloggade användaren, inte en butik eller en roll.
  function updateLanguage(user, language) {
    if (language === undefined) fail("Ogiltigt språk.");
    user.language = validateLanguage(language);
    return safeUser(user);
  }
  function myShops(user) {
    return [...shops.values()]
      .filter((shop) => shop.members.some((m) => m.userId === user.id))
      .map((shop) => ({
        id: shop.id,
        name: shop.name,
        logo: shop.logo,
        theme: shop.theme,
        currency: shop.currency,
        role: shop.members.find((m) => m.userId === user.id).role,
      }));
  }
  function session(user) {
    const token = randomBytes(32).toString("hex");
    sessions.set(token, {
      userId: user.id,
      expiresAt: Date.now() + 12 * 60 * 60 * 1000,
    });
    return { token, user: safeUser(user), shops: myShops(user) };
  }
  function authenticate(token) {
    const entry = sessions.get(token);
    if (!entry || entry.expiresAt < Date.now()) {
      sessions.delete(token);
      fail("Logga in igen.", 401);
    }
    return users.get(entry.userId);
  }
  function access(user, shopId) {
    const shop = shops.get(shopId);
    const membership = shop?.members.find((m) => m.userId === user.id);
    // Lämna aldrig ut en annan butiks data, även om man känner till dess ID.
    if (!membership) fail("Butiken finns inte eller är inte tillgänglig.", 404);
    return { shop, role: membership.role };
  }
  function view(shop, role) {
    const { members, checkoutReceipts, ...data } = shop;
    return {
      ...data,
      role,
      billing: shopBilling(shop),
      members: members.map((m) => {
        const user = users.get(m.userId);
        return {
          userId: m.userId,
          name: user?.name ?? "Okänd",
          email: role === "owner" ? user?.email : undefined,
          role: m.role,
        };
      }),
    };
  }
  function createShop(user, body) {
    requireWrite(billingFor(user));
    const shop = makeShop(body.name, user, body.currency, body.theme, body);
    shops.set(shop.id, shop);
    return view(shop, "owner");
  }
  function addMember(shop, body) {
    const email = string(body.email, "E-post", 150).toLowerCase();
    const user = [...users.values()].find((u) => !u.demo && u.email === email);
    if (!user)
      fail("Testkontot finns inte. Be personen skapa ett konto först.");
    if (shop.members.some((m) => m.userId === user.id))
      fail("Personen tillhör redan butiken.", 409);
    shop.members.push({ userId: user.id, role: "member" });
  }
  return {
    users,
    shops,
    sessions,
    register,
    demo,
    login,
    safeUser,
    updateLanguage,
    myShops,
    authenticate,
    access,
    view,
    createShop,
    addMember,
    billingFor,
    shopBilling,
    demoBilling,
    requireWrite,
  };
}

export function inventoryInput(shop, body, existing) {
  // När mål är avstängda sparas tidigare mål utan att kunna ändras.
  const goal = moduleEnabled(shop, "production")
    ? body.goal == null
      ? null
      : integer(body.goal, "Tillverkningsmål", 1)
    : (existing?.goal ?? null);
  if (
    !moduleEnabled(shop, "production") &&
    body.goal !== undefined &&
    body.goal !== goal
  )
    fail("Tillverkningsmål är avstängt.", 403);
  return {
    name: string(body.name, "Produktnamn"),
    group: string(body.group ?? "", "Produktgrupp", 100, true),
    categoryId: memberOf(shop.categories, body.categoryId, "kategori", true),
    makerId: memberOf(shop.makers, body.makerId, "maker", true),
    priceCents: price(body.priceCents),
    quantity: integer(body.quantity, "Antal i lager"),
    goal,
    image: image(body.image ?? ""),
  };
}
export function saleInput(shop, body) {
  if (body.inventoryId && !moduleEnabled(shop, "inventory"))
    fail("Inventory är avstängt.", 403);
  const product = body.inventoryId
    ? getItem(shop.inventory, body.inventoryId)
    : null;
  const quantity = integer(body.quantity, "Antal", 1);
  const makerId = memberOf(shop.makers, body.makerId, "maker");
  const paymentId = memberOf(shop.payments, body.paymentId, "betalsätt");
  const sale = {
    id: id(),
    inventoryId: product?.id ?? null,
    name: product?.name ?? string(body.name, "Produktnamn"),
    group: product?.group ?? "",
    priceCents: price(body.priceCents),
    quantity,
    maker: labelOf(shop.makers, makerId),
    payment: labelOf(shop.payments, paymentId),
    date: timestamp(),
  };
  if (product && product.quantity < quantity)
    fail("Det finns inte tillräckligt i lager.", 409);
  return { sale, product };
}
export function expenseInput(shop, body) {
  const eventId =
    body.eventId == null || body.eventId === "" ? null : body.eventId;
  if (eventId !== null) getItem(shop.events, eventId);
  if (!expenseCategories.some(([key]) => key === body.category))
    fail("Välj en giltig utgiftskategori.");
  return {
    name: string(body.name, "Utgift"),
    category: body.category,
    date: date(body.date),
    amountCents: integer(body.amountCents, "Belopp", 1, 100000000),
    eventId,
    note: string(body.note ?? "", "Anteckning", 500, true),
  };
}
function checkedDashboardLayout(layout) {
  if (!isValidDashboardLayout(layout)) fail("Ogiltig widgetlayout.");
  return layout.map(({ id, size }) => ({ id, size }));
}
// Separat endpoint för layoutredigering. Validera hela ändringen innan data uppdateras.
export function updateDashboard(shop, body) {
  if (body.dashboard === undefined || body.dashboardLayout === undefined)
    fail("Ogiltig widgetlayout.");
  const dashboard = flags(body.dashboard, dashboardOptions, defaultDashboard());
  const dashboardLayout = checkedDashboardLayout(body.dashboardLayout);
  Object.assign(shop, { dashboard, dashboardLayout });
}
export function updateSettings(shop, body) {
  const next = {
    name: string(body.name, "Butiksnamn"),
    description: string(body.description ?? "", "Beskrivning", 200, true),
    logo: image(body.logo ?? ""),
    theme: body.theme,
    currency: body.currency,
    modules: validateModules(flags(body.modules, moduleOptions, shop.modules)),
    dashboard: flags(
      body.dashboard,
      dashboardOptions,
      dashboardDraft(shop).dashboard,
    ),
  };
  if (!themes.includes(next.theme) || !currencies.includes(next.currency))
    fail("Kontrollera tema och valuta.");
  if (next.currency !== shop.currency && hasFinancialRecords(shop))
    fail("Valutan kan inte ändras när butiken har ekonomiska poster.");
  for (const key of ["categories", "makers", "payments"]) {
    if (
      !Array.isArray(body[key]) ||
      body[key].length > 40 ||
      (key !== "categories" && !body[key].length)
    )
      fail("Inställningslistan är ogiltig.");
    const old = shop[key],
      usedIds = new Set(),
      usedNames = new Set();
    next[key] = body[key].map((item) => {
      const name = string(item.name, "Namn", 60);
      let optionId = item.id;
      if (optionId && !old.some((option) => option.id === optionId))
        fail("Ogiltigt alternativ.");
      if (!optionId) optionId = id();
      if (usedIds.has(optionId) || usedNames.has(name.toLocaleLowerCase("sv")))
        fail("Namnen måste vara unika.");
      usedIds.add(optionId);
      usedNames.add(name.toLocaleLowerCase("sv"));
      return { id: optionId, name };
    });
  }
  for (const item of shop.inventory) {
    if (
      item.categoryId &&
      !next.categories.some((c) => c.id === item.categoryId)
    )
      fail("Flytta produkter från kategorin innan du tar bort den.");
    if (item.makerId && !next.makers.some((m) => m.id === item.makerId))
      fail("Byt maker på berörda produkter först.");
  }
  for (const item of [...shop.commissions, ...shop.tasks])
    if (item.makerId && !next.makers.some((m) => m.id === item.makerId))
      fail("Byt maker på tilldelade uppgifter och commissions först.");
  // Döljning raderar aldrig data. Ett tomt aktivt konvent kan dock kopplas loss.
  if (!next.modules.calendar && !shop.sales.length && shop.activeEventId) {
    next.activeEventId = null;
    next.salesRoundId = id();
  }
  Object.assign(shop, next);
}
