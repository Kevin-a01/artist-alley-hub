import {
  dashboardOptions,
  defaultDashboard,
  moduleEnabled,
  widgetEnabled,
} from "./workspace.js";

// Samma widget-ID:n och tillåtna storlekar används i React och Express.
// Statistikrutorna kan vara kompakta, medan innehållsrika kort behöver minst halv bredd.
const compactWidgets = new Set([
  "inventory",
  "production",
  "sales",
  "commissions",
]);
export const widgetSizes = (id) =>
  compactWidgets.has(id) ? ["small", "medium", "large"] : ["medium", "large"];
export const dashboardSizeOptions = [
  ["small", "Liten"],
  ["medium", "Mellan"],
  ["large", "Hel bredd"],
];
export const defaultDashboardLayout = () =>
  dashboardOptions.map(([id]) => ({
    id,
    size: compactWidgets.has(id) ? "small" : "medium",
  }));

// Vid senare tillägg av widgets kan befintliga sparade layouter kompletteras med standardvärden.
export function normalizeDashboardLayout(layout) {
  const validIds = new Set(dashboardOptions.map(([id]) => id));
  const result = [];
  const seen = new Set();
  for (const item of Array.isArray(layout) ? layout : []) {
    if (!item || !validIds.has(item.id) || seen.has(item.id)) continue;
    const validSizes = widgetSizes(item.id);
    result.push({
      id: item.id,
      size: validSizes.includes(item.size) ? item.size : validSizes[0],
    });
    seen.add(item.id);
  }
  for (const item of defaultDashboardLayout())
    if (!seen.has(item.id)) result.push(item);
  return result;
}

// Servern accepterar bara en komplett lista med kända, unika ID:n och giltiga storlekar.
export function isValidDashboardLayout(layout) {
  if (!Array.isArray(layout) || layout.length !== dashboardOptions.length)
    return false;
  const ids = new Set(dashboardOptions.map(([id]) => id));
  for (const item of layout) {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item) ||
      Object.keys(item).length !== 2 ||
      !ids.delete(item.id) ||
      !widgetSizes(item.id).includes(item.size)
    )
      return false;
  }
  return ids.size === 0;
}

export function dashboardDraft(shop) {
  const dashboard = defaultDashboard();
  for (const [id] of dashboardOptions) {
    // Kompatibilitet med det tidigare gemensamma kortvalet för produktion.
    const value =
      shop.dashboard?.[id] ??
      (id === "productionPlan" ? shop.dashboard?.production : undefined);
    if (typeof value === "boolean") dashboard[id] = value;
  }
  return {
    dashboard,
    dashboardLayout: normalizeDashboardLayout(shop.dashboardLayout),
  };
}

export function availableWidgets(shop) {
  return dashboardOptions.filter(([, , module]) => moduleEnabled(shop, module));
}

export function visibleWidgets(shop, preferences) {
  return preferences.dashboardLayout.filter(({ id }) =>
    widgetEnabled({ ...shop, dashboard: preferences.dashboard }, id),
  );
}

// Flytta ett kort till positionen för ett annat. Dolda kort behålls i listan.
export function moveWidget(layout, id, targetId) {
  const from = layout.findIndex((item) => item.id === id);
  const to = layout.findIndex((item) => item.id === targetId);
  if (from < 0 || to < 0 || from === to) return layout;
  const result = [...layout];
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}
