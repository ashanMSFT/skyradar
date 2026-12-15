import { API_BASE } from "./config.js";

const KEY = "skyradar-token";

export function getToken() {
  try {
    const { token, exp } = JSON.parse(localStorage.getItem(KEY) || "null") || {};
    if (token && exp > Date.now()) return token;
  } catch {}
  clearToken();
  return null;
}
export const clearToken = () => localStorage.removeItem(KEY);

/** Exchanges the PIN for a token. Throws Error with a user-facing message on failure. */
export async function login(pin) {
  const res = await fetch(`${API_BASE}/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin }),
  });
  if (res.status === 401) throw new Error("Wrong PIN. Try again.");
  if (res.status === 429) throw new Error("Too many attempts. Wait a minute.");
  if (!res.ok) throw new Error(`Sign-in unavailable (${res.status}).`);
  localStorage.setItem(KEY, JSON.stringify(await res.json()));
}

/** fetch() with the access token; calls onUnauthorized when the server rejects it. */
export async function apiFetch(url, onUnauthorized) {
  const res = await fetch(url, { headers: { "x-access-token": getToken() || "" } });
  if (res.status === 401) {
    clearToken();
    if (onUnauthorized) onUnauthorized();
  }
  return res;
}
