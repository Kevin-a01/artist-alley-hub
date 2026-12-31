// Samma origin genom Vite-proxyn; ingen Railway- eller Pawsisters-URL.
export async function api(path, { token, method = "GET", body, signal } = {}) {
  const response = await fetch("/api" + path, {
    method,
    signal,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok)
    throw Object.assign(new Error(result.error || "Kunde inte nå API:t."), {
      status: response.status,
    });
  return result;
}
