import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createStore } from "../server/store.js";

// Rendera riktiga React-sidor utan webbläsare. Fångar bland annat glömda
// översättningar i navigationen och fel i hooks på respektive sida.
test("Alla React-sidor kan renderas på engelska och svenska", async () => {
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
  });
  try {
    const { LanguageProvider } = await vite.ssrLoadModule("/src/i18n.jsx");
    const { default: Layout } = await vite.ssrLoadModule(
      "/src/components/Layout.jsx",
    );
    const pages = [
      "Auth",
      "Onboarding",
      "Dashboard",
      "Inventory",
      "Sales",
      "Calendar",
      "Commissions",
      "History",
      "Settings",
      "Finance",
      "Analytics",
    ];
    const modules = await Promise.all(
      pages.map((name) => vite.ssrLoadModule("/src/pages/" + name + ".jsx")),
    );
    const store = createStore();
    const expected = {
      en: [
        "Welcome back",
        "Create your workspace",
        "Still to make",
        "Quantity in stock",
        "Active sales",
        "Upcoming events",
        "Active commissions",
        "Search conventions",
        "Account settings",
        "Convention budgets",
        "Sales by month",
      ],
      sv: [
        "Välkommen tillbaka",
        "Skapa din arbetsyta",
        "Kvar att tillverka",
        "Antal i lager",
        "Aktiv försäljning",
        "Kommande event",
        "Aktiva beställningar",
        "Sök konvent",
        "Kontoinställningar",
        "Konventbudgetar",
        "Försäljning per månad",
      ],
    };
    for (const language of ["en", "sv"]) {
      // Simulera webbläsarens sparade språkval.
      globalThis.sessionStorage = { getItem: () => language, setItem() {} };
      const session = store.demo({ language });
      const { shop } = store.access(
        store.authenticate(session.token),
        session.shops[0].id,
      );
      const props = {
        shop: store.view(shop, "owner"),
        user: session.user,
        shops: session.shops,
        page: "overview",
        navigate() {},
        mutate() {},
        saveLanguage() {},
        onLogin() {},
        create() {},
        logout() {},
      };
      for (let i = 0; i < pages.length; i++) {
        const html = renderToStaticMarkup(
          h(LanguageProvider, null, h(modules[i].default, props)),
        );
        assert.ok(
          html.includes(expected[language][i]),
          pages[i] + " missing " + expected[language][i],
        );
      }
      const salesPage = renderToStaticMarkup(
        h(LanguageProvider, null, h(modules[4].default, props)),
      );
      const inventoryPage = renderToStaticMarkup(
        h(LanguageProvider, null, h(modules[3].default, props)),
      );
      assert.ok(
        salesPage.includes(language === "en" ? "Quick checkout" : "Snabbkassa"),
      );
      assert.ok(
        inventoryPage.includes(
          language === "en" ? "Import CSV" : "Importera CSV",
        ),
      );
      // Kontrollera att React använder sparad ordning, bredd och synlighet.
      const dashboardShop = {
        ...props.shop,
        dashboard: { ...props.shop.dashboard, production: false },
        dashboardLayout: [
          { id: "history", size: "large" },
          ...props.shop.dashboardLayout.filter((item) => item.id !== "history"),
        ],
      };
      const overview = renderToStaticMarkup(
        h(
          LanguageProvider,
          null,
          h(modules[2].default, { ...props, shop: dashboardShop }),
        ),
      );
      assert.ok(
        overview.indexOf('data-widget-id="history"') <
          overview.indexOf('data-widget-id="inventory"'),
      );
      assert.ok(
        overview.includes('data-widget-id="history" data-size="large"'),
      );
      assert.ok(!overview.includes('data-widget-id="production"'));
      assert.ok(overview.includes('data-widget-id="productionPlan"'));
      assert.ok(
        overview.includes(
          language === "en" ? "Edit widgets" : "Redigera widgets",
        ),
      );
      const memberOverview = renderToStaticMarkup(
        h(
          LanguageProvider,
          null,
          h(modules[2].default, {
            ...props,
            shop: { ...dashboardShop, role: "member" },
          }),
        ),
      );
      assert.ok(
        !memberOverview.includes(
          language === "en" ? "Edit widgets" : "Redigera widgets",
        ),
      );
      const nav = renderToStaticMarkup(
        h(LanguageProvider, null, h(Layout, props)),
      );
      assert.ok(nav.includes(language === "en" ? "Overview" : "Överblick"));
    }
  } finally {
    await vite.close();
  }
});
