// Gemensamma definitioner för React och Express. Samma nycklar används senare i PostgreSQL.
export const moduleOptions = [
  ["sales", "Försäljning", "Registrera köp och arkivera konvent."],
  ["inventory", "Inventory", "Produkter, varianter och lagersaldo."],
  [
    "production",
    "Tillverkningsmål",
    "Planera hur många produkter du behöver tillverka.",
  ],
  ["calendar", "Kalender", "Event, deadlines och checklistor."],
  ["commissions", "Commissions", "Hantera specialbeställningar."],
  ["history", "Historik", "Visa arkiverade försäljningar."],
  ["expenses", "Ekonomi", "Konventbudget, utgifter och resultat."],
  [
    "analytics",
    "Statistik",
    "Analysera försäljning per produkt, maker och konvent.",
  ],
];
// Ordningen här är standardordningen i Overview. Varje faktiskt kort har ett eget ID.
export const dashboardOptions = [
  ["inventory", "Lagervärde", "inventory"],
  ["production", "Kvar att tillverka", "production"],
  ["sales", "Aktiv försäljning", "sales"],
  ["commissions", "Aktiva commissions", "commissions"],
  ["expenses", "Ekonomisk överblick", "expenses"],
  ["analytics", "Försäljningsstatistik", "analytics"],
  ["calendar", "Nästa event", "calendar"],
  ["checklist", "Checklista", "calendar"],
  ["productionPlan", "Tillverkningsplan", "production"],
  ["history", "Senaste konvent", "history"],
];
export const templates = [
  {
    id: "artist-alley",
    label: "Artist Alley",
    description: "Prints, stickers och merchandise på konvent.",
    categories: ["Stickers", "Prints", "Keychains", "Plushies", "Övrigt"],
    enabled: [
      "sales",
      "inventory",
      "production",
      "calendar",
      "commissions",
      "history",
      "expenses",
      "analytics",
    ],
  },
  {
    id: "handmade",
    label: "Handmade & Crafts",
    description: "Hantverk, marknader och handgjorda kollektioner.",
    categories: ["Smycken", "Textil", "Dekoration", "Accessoarer", "Övrigt"],
    enabled: [
      "sales",
      "inventory",
      "production",
      "calendar",
      "history",
      "expenses",
      "analytics",
    ],
  },
  {
    id: "commissions",
    label: "Commissions",
    description: "Illustrationer och kreativa uppdrag på beställning.",
    categories: ["Digitalt", "Traditionellt", "Specialbeställningar"],
    enabled: ["commissions", "calendar"],
  },
  {
    id: "custom",
    label: "Egen arbetsyta",
    description: "Börja tomt och välj funktioner själv.",
    categories: [],
    enabled: [],
  },
];
export const defaultModules = (template = templates[0]) =>
  Object.fromEntries(
    moduleOptions.map(([key]) => [key, template.enabled.includes(key)]),
  );
export const defaultDashboard = () =>
  Object.fromEntries(dashboardOptions.map(([key]) => [key, true]));

// Nya arbetsytor rekommenderar kärnfunktionerna i stället för alla moduler.
// Befintliga butiker och fullständiga demos behåller sina tidigare inställningar.
export function starterModules(template = templates[0]) {
  const modules = defaultModules(template);
  if (["artist-alley", "handmade"].includes(template.id)) {
    modules.expenses = false;
    modules.analytics = false;
    modules.commissions = false;
  }
  return modules;
}

// En första överblick med ett kort per aktiv funktion. Fler kort kan läggas
// till direkt i Overview och när ägaren aktiverar ytterligare funktioner.
export function starterDashboard(modules) {
  return Object.fromEntries(
    dashboardOptions.map(([id, , module]) => [
      id,
      !!modules[module] && !["checklist", "productionPlan"].includes(id),
    ]),
  );
}

// Tillverkningsmål är en del av inventory, inte en separat lagertabell.
export function toggleModule(modules, key, enabled) {
  const next = { ...modules, [key]: enabled };
  if (key === "inventory" && !enabled) next.production = false;
  if (key === "production" && enabled) next.inventory = true;
  return next;
}
export function moduleEnabled(shop, key) {
  return shop.modules?.[key] ?? true;
}
export function widgetEnabled(shop, key) {
  const option = dashboardOptions.find(([id]) => id === key);
  return (
    !!option &&
    moduleEnabled(shop, option[2]) &&
    (shop.dashboard?.[key] ??
      (key === "productionPlan" ? shop.dashboard?.production : undefined) ??
      true)
  );
}
export function pageEnabled(shop, page) {
  return (
    page === "overview" ||
    page === "settings" ||
    page === "billing" ||
    (moduleOptions.some(([key]) => key === page && key !== "production") &&
      moduleEnabled(shop, page))
  );
}
