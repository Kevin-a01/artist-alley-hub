import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server/app.js";
import { createStore } from "../server/store.js";
import { plan, dayMs, billingSnapshot } from "../shared/billing.js";
import { newBilling } from "../server/billing.js";

test("Provperiod är exakt 30 dagar och priset är 49 SEK/månad", () => {
  const now = Date.parse("2027-01-01T10:00:00Z");
  const billing = newBilling(now);
  assert.equal(plan.priceCents, 4900);
  assert.equal(plan.currency, "SEK");
  assert.equal(billingSnapshot(billing, now).daysRemaining, 30);
  assert.equal(billingSnapshot(billing, now + 30 * dayMs - 1).canWrite, true);
  assert.equal(billingSnapshot(billing, now + 30 * dayMs).status, "expired");
});

test("Betalväggen spärrar skrivning för ägare och medlemmar men tillåter läsning; demoaktivering återställer åtkomst", async () => {
  let now = Date.parse("2027-01-01T10:00:00Z");
  const server = createApp(createStore({ clock: () => now })).listen(
    0,
    "127.0.0.1",
  );
  await new Promise((resolve) => server.once("listening", resolve));
  const base = "http://127.0.0.1:" + server.address().port + "/api";
  async function call(path, method = "GET", token, body, status = 200) {
    const res = await fetch(base + path, {
      method,
      headers: {
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const result = await res.json();
    assert.equal(res.status, status, JSON.stringify(result));
    return result;
  }
  async function register(name) {
    return call(
      "/auth/register",
      "POST",
      null,
      {
        name,
        email: name + "@example.test",
        password: "test-password",
        shopName: name,
      },
      201,
    );
  }
  try {
    const owner = await register("Owner"),
      p = "/shops/" + owner.shops[0].id,
      t = owner.token;
    assert.equal(owner.user.billing.status, "trial");
    now += dayMs * 5;
    const member = await register("Member");
    const joined = await call(p + "/members", "POST", t, {
      email: "member@example.test",
    });
    const created = await call(p + "/inventory", "POST", member.token, {
      name: "Print",
      quantity: 2,
      priceCents: 10000,
    });
    assert.equal(created.inventory.length, 1);
    const second = await call(
      "/shops",
      "POST",
      t,
      { name: "Second", currency: "SEK", theme: "sage" },
      201,
    );
    now += dayMs * 25;
    assert.equal((await call("/billing", "GET", t)).billing.status, "expired");
    const expired = await call(p, "GET", member.token);
    assert.equal(expired.billing.canWrite, false);
    assert.equal(expired.inventory.length, 1);
    await call(
      p + "/inventory",
      "POST",
      t,
      { name: "A", quantity: 1, priceCents: 0 },
      402,
    );
    await call(
      p + "/inventory",
      "POST",
      member.token,
      { name: "A", quantity: 1, priceCents: 0 },
      402,
    );
    await call(p + "/sales/checkout", "POST", t, { clientId: "x" }, 402);
    await call("/shops", "POST", t, { name: "Third" }, 402);
    await call("/billing/demo", "POST", t, { action: "reset" }, 400);
    const restored = await call("/billing/demo", "POST", t, {
      action: "activate",
    });
    assert.equal(restored.user.billing.status, "active");
    assert.equal(restored.user.billing.daysRemaining, 30);
    assert.equal(
      (await call("/billing/demo", "POST", t, { action: "activate" })).user
        .billing.accessEndsAt,
      restored.user.billing.accessEndsAt,
    );
    assert.equal(
      (await call("/shops/" + second.id, "GET", t)).billing.canWrite,
      true,
    );
    const changed = await call(p + "/inventory", "POST", member.token, {
      name: "A",
      quantity: 1,
      priceCents: 10,
    });
    assert.equal(changed.inventory.length, 2);
    const cancelled = await call("/billing/demo", "POST", t, {
      action: "cancel",
    });
    assert.equal(cancelled.user.billing.cancelAtPeriodEnd, true);
    assert.equal(cancelled.user.billing.canWrite, true);
    now += dayMs * 30;
    assert.equal((await call(p, "GET", t)).billing.status, "expired");
    const demo = await call("/auth/demo", "POST", null, {}, 201);
    await call("/billing/demo", "POST", demo.token, { action: "expire" });
    assert.equal(
      (await call("/billing", "GET", demo.token)).billing.status,
      "expired",
    );
    await call("/billing/demo", "POST", demo.token, { action: "reset" });
    assert.equal(
      (await call("/billing", "GET", demo.token)).billing.status,
      "trial",
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
