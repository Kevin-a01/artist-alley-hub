import { fail, id, saleInput } from "./store.js";

// En varukorg sparas atomärt. clientId gör att samma försök kan skickas igen
// efter ett avbrott utan att lagret dras dubbelt. I PostgreSQL ska kvittot ligga
// i samma transaktion som raderna och lagret, med en unik nyckel per butik/konto.
export function checkout(shop, userId, body) {
  if (
    !body ||
    typeof body.clientId !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      body.clientId,
    ) ||
    !Array.isArray(body.lines) ||
    !body.lines.length ||
    body.lines.length > 100 ||
    body.lines.some((line) => !line || typeof line !== "object")
  )
    fail("Ogiltig varukorg.");
  const key = userId + ":" + body.clientId;
  const fingerprint = JSON.stringify([
    body.roundId,
    body.eventId,
    body.currency,
    body.soldAt,
    body.paymentId,
    body.lines.map((line) => [
      line.inventoryId,
      line.makerId,
      line.quantity,
      line.priceCents,
    ]),
  ]);
  const receipt = shop.checkoutReceipts.get(key);
  if (receipt !== undefined) {
    if (receipt !== fingerprint)
      fail("Försäljnings-ID har redan använts.", 409);
    return;
  }
  // Ett konvent kan ha arkiverats på en annan enhet medan klienten var offline.
  if (
    body.roundId !== shop.salesRoundId ||
    body.eventId !== shop.activeEventId ||
    body.currency !== shop.currency
  )
    fail(
      "Konventet eller valutan har ändrats. Kontrollera den väntande försäljningen.",
      409,
    );
  if (
    typeof body.soldAt !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(body.soldAt)
  )
    fail("Ogiltig försäljningstid.");
  const soldAt = new Date(body.soldAt);
  if (
    Number.isNaN(+soldAt) ||
    soldAt.toISOString() !== body.soldAt ||
    +soldAt > Date.now() + 86400000
  )
    fail("Ogiltig försäljningstid.");
  const changes = new Map(),
    sales = [],
    checkoutId = id();
  for (const line of body.lines) {
    if (!line.inventoryId) fail("Välj en lagerprodukt.");
    const { sale, product } = saleInput(shop, {
      ...line,
      paymentId: body.paymentId,
    });
    const quantity = (changes.get(product.id) ?? 0) + sale.quantity;
    if (quantity > product.quantity)
      fail("Det finns inte tillräckligt i lager.", 409);
    changes.set(product.id, quantity);
    sales.push({ ...sale, date: body.soldAt, checkoutId });
  }
  // Ingen förändring sker förrän samtliga rader är validerade.
  for (const [productId, quantity] of changes)
    shop.inventory.find((item) => item.id === productId).quantity -= quantity;
  shop.sales.unshift(...sales);
  shop.checkoutReceipts.set(key, fingerprint);
}
