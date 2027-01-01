import { useEffect, useRef, useState } from "react";

// En separat localStorage-nyckel per köp förhindrar att två flikar skriver över
// varandras kö. Ingen sessionstoken eller kundinformation lagras i kön.
const prefix = (userId, shopId) =>
  `artist-alley-hub-checkout:v1:${userId}:${shopId}:`;
export function readPending(storage, userId, shopId) {
  const start = prefix(userId, shopId);
  const items = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(start)) continue;
    const raw = storage.getItem(key);
    if (raw === null) continue;
    const record = JSON.parse(raw);
    if (
      !record?.body?.clientId ||
      typeof record.body.soldAt !== "string" ||
      !Array.isArray(record.body.lines) ||
      !Array.isArray(record.labels)
    )
      throw new Error("Kön kunde inte läsas.");
    items.push(record);
  }
  return items.sort(
    (a, b) =>
      a.body.soldAt.localeCompare(b.body.soldAt) ||
      a.body.clientId.localeCompare(b.body.clientId),
  );
}
export function stashPending(storage, userId, shopId, record) {
  storage.setItem(
    prefix(userId, shopId) + record.body.clientId,
    JSON.stringify(record),
  );
}
export function removePending(storage, userId, shopId, clientId) {
  storage.removeItem(prefix(userId, shopId) + clientId);
}
export function pendingQuantity(records, inventoryId) {
  return records.reduce(
    (sum, record) =>
      sum +
      record.body.lines
        .filter((line) => line.inventoryId === inventoryId)
        .reduce((n, line) => n + line.quantity, 0),
    0,
  );
}

// Kön hör till inloggat konto + butik. Den behövs bara för snabbkassan.
// Synkning sker i turordning och stannar vid ett fel så att inga köp tappas bort.
export default function useCheckoutQueue(shop, user, mutate) {
  const userId = user?.id,
    shopId = shop.id;
  const [records, setRecords] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [online, setOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine !== false,
  );
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const running = useRef(false),
    mounted = useRef(false);
  const mutateRef = useRef(mutate);
  mutateRef.current = mutate;
  function refresh() {
    try {
      const current = readPending(localStorage, userId, shopId);
      if (mounted.current) {
        setRecords(current);
        setReady(true);
      }
      return current;
    } catch {
      if (mounted.current) {
        setReady(false);
        setError("Kön kunde inte läsas. Kontrollera webbläsarens lagring.");
      }
      return null;
    }
  }
  async function sync() {
    if (!mounted.current || running.current || !navigator.onLine) return;
    running.current = true;
    setSyncing(true);
    setError("");
    try {
      let items = refresh();
      while (mounted.current && items?.length && navigator.onLine) {
        const first = items[0];
        // Samma clientId skickas vid varje försök även efter omladdning.
        const result = await mutateRef.current(
          "/sales/checkout",
          "POST",
          first.body,
          {
            quiet: true,
            signal: AbortSignal.timeout(8000),
          },
        );
        if (
          result?.id !== shopId ||
          result.checkoutConfirmedId !== first.body.clientId
        )
          throw new Error(
            "Synkningen misslyckades. Köpen finns kvar på den här enheten.",
          );
        removePending(localStorage, userId, shopId, first.body.clientId);
        items = refresh();
      }
    } catch (err) {
      if (mounted.current)
        setError(
          err.status && err.status < 500
            ? err.message
            : "Synkningen misslyckades. Köpen finns kvar på den här enheten.",
        );
    } finally {
      running.current = false;
      if (mounted.current) {
        setSyncing(false);
        refresh();
      }
    }
  }
  function enqueue(record) {
    // Skriv alltid till lagringen före nätverksanropet. Vid fullt lagringsutrymme
    // får användaren ett tydligt fel och varukorgen behålls.
    const current = refresh();
    if (!current)
      throw new Error(
        "Kön kunde inte läsas. Kontrollera webbläsarens lagring.",
      );
    if (current.length >= 100)
      throw new Error("Synka väntande köp innan du registrerar fler.");
    try {
      stashPending(localStorage, userId, shopId, record);
    } catch {
      throw new Error("Köpet kunde inte sparas lokalt. Varukorgen behålls.");
    }
    refresh();
    void sync();
  }
  function discard(clientId) {
    if (running.current) return;
    try {
      removePending(localStorage, userId, shopId, clientId);
      setError("");
      refresh();
    } catch {
      setError("Kön kunde inte läsas. Kontrollera webbläsarens lagring.");
    }
  }
  useEffect(() => {
    mounted.current = true;
    refresh();
    void sync();
    function reconnect() {
      setOnline(true);
      void sync();
    }
    function disconnect() {
      setOnline(false);
    }
    function storageChanged(event) {
      if (!event.key || event.key.startsWith(prefix(userId, shopId))) refresh();
    }
    window.addEventListener("online", reconnect);
    window.addEventListener("offline", disconnect);
    window.addEventListener("storage", storageChanged);
    return () => {
      mounted.current = false;
      window.removeEventListener("online", reconnect);
      window.removeEventListener("offline", disconnect);
      window.removeEventListener("storage", storageChanged);
    };
  }, [userId, shopId]);
  return { records, syncing, online, error, ready, enqueue, sync, discard };
}
