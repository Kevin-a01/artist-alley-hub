import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dashboardOptions,
  defaultDashboard,
  defaultModules,
  toggleModule,
} from "../shared/workspace.js";
import {
  dashboardDraft,
  defaultDashboardLayout,
  isValidDashboardLayout,
  moveWidget,
  normalizeDashboardLayout,
  visibleWidgets,
  availableWidgets,
} from "../shared/dashboard.js";

test("Widgetlayout validerar ID, storlek, dubletter och fyller på nya kort", () => {
  const layout = defaultDashboardLayout();
  assert.equal(layout.length, dashboardOptions.length);
  assert.ok(isValidDashboardLayout(layout));
  assert.ok(!isValidDashboardLayout(layout.slice(1)));
  assert.ok(
    !isValidDashboardLayout(
      layout.map((item, i) => (i === 1 ? layout[0] : item)),
    ),
  );
  assert.ok(
    !isValidDashboardLayout(
      layout.map((item) =>
        item.id === "inventory" ? { ...item, size: "enormous" } : item,
      ),
    ),
  );
  assert.ok(
    !isValidDashboardLayout(
      layout.map((item) =>
        item.id === "calendar" ? { ...item, size: "small" } : item,
      ),
    ),
  );
  const normalized = normalizeDashboardLayout([
    { id: "history", size: "large" },
    { id: "calendar", size: "small" },
    { id: "history", size: "medium" },
    { id: "unknown", size: "small" },
  ]);
  assert.deepEqual(normalized.slice(0, 2), [
    { id: "history", size: "large" },
    { id: "calendar", size: "medium" },
  ]);
  assert.ok(isValidDashboardLayout(normalized));
});

test("Ordning, storlek och synlighet bevaras när en funktion stängs av", () => {
  const layout = defaultDashboardLayout();
  const moved = moveWidget(layout, "history", "inventory");
  assert.equal(moved[0].id, "history");
  assert.equal(layout[0].id, "inventory");
  assert.deepEqual(moveWidget(moved, "unknown", "sales"), moved);
  const shop = {
    modules: defaultModules(),
    dashboard: { ...defaultDashboard(), production: false },
    dashboardLayout: moved,
  };
  const draft = dashboardDraft(shop);
  assert.equal(draft.dashboard.productionPlan, true); // tillverkningsplanen kan visas separat
  assert.ok(
    !visibleWidgets(shop, draft).some((item) => item.id === "production"),
  );
  assert.ok(
    visibleWidgets(shop, draft).some((item) => item.id === "productionPlan"),
  );
  const off = {
    ...shop,
    modules: toggleModule(shop.modules, "inventory", false),
  };
  assert.ok(
    !availableWidgets(off).some(([id]) =>
      ["inventory", "production", "productionPlan"].includes(id),
    ),
  );
  assert.deepEqual(dashboardDraft(off), draft);
  const on = { ...off, modules: toggleModule(off.modules, "production", true) };
  assert.deepEqual(
    visibleWidgets(on, dashboardDraft(on)),
    visibleWidgets(shop, draft),
  );
  const legacy = dashboardDraft({
    dashboard: { production: false },
    modules: defaultModules(),
  });
  assert.equal(legacy.dashboard.productionPlan, false);
});
