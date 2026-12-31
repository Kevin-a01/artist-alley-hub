import { test } from "node:test";
import assert from "node:assert/strict";
import {
  defaultLanguage,
  isLanguage,
  localeFor,
  translate,
  english,
} from "../shared/i18n.js";
import {
  templates,
  moduleOptions,
  dashboardOptions,
} from "../shared/workspace.js";
import { dateText, money, themeOptions } from "../client/src/utils.js";

test("Översättning, valideringsfel och lokala datum- och valutaformat", () => {
  assert.equal(defaultLanguage, "en");
  assert.equal(isLanguage("sv"), true);
  assert.equal(isLanguage("de"), false);
  assert.equal(translate("en", "Försäljning"), "Sales");
  assert.equal(translate("sv", "Försäljning"), "Försäljning");
  assert.equal(translate("en", "Pris är ogiltigt."), "Price is invalid.");
  assert.equal(translate("en", "Välj betalsätt."), "Choose payment method.");
  assert.equal(translate("en", " st"), " pcs");
  assert.equal(translate("en", " "), " ");
  assert.equal(localeFor("sv"), "sv-SE");
  assert.equal(dateText("2027-01-01", localeFor("en")), "1 Jan 2027");
  assert.equal(dateText("2027-01-01", localeFor("sv")), "1 jan. 2027");
  assert.notEqual(
    money(12345, "SEK", localeFor("en")),
    money(12345, "SEK", localeFor("sv")),
  );
});

test("Alla svenska etiketter i mallar, moduler, dashboard och teman har översättning", () => {
  const strings = [
    ...moduleOptions.flatMap(([, label, detail]) => [label, detail]),
    ...dashboardOptions.map(([, label]) => label),
    ...templates.flatMap(({ label, description, categories }) => [
      label,
      description,
      ...categories,
    ]),
    ...themeOptions.map(([, label]) => label),
  ];
  for (const value of strings) {
    if (/[åäö]/i.test(value)) assert.ok(Object.hasOwn(english, value), value);
  }
});
