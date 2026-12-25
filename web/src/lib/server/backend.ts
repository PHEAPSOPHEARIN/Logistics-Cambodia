import type { components } from "../api-types";

export type Session = components["schemas"]["SessionDto"];

/**
 * Calls the NestJS API from the Next server. The visitor's IP is passed on so that
 * rate limits apply per visitor and not to this server as a whole.
 */
export function backendFetch(path: string, incoming: Headers, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  // The last entry is the one our reverse proxy added; earlier ones are client-supplied.
  const clientIp = incoming.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  if (clientIp) headers.set("x-forwarded-for", clientIp);
  if (typeof init.body === "string" || init.body instanceof ArrayBuffer) {
    headers.set("content-type", headers.get("content-type") ?? "application/json");
  }
  const base = process.env.API_URL ?? "http://localhost:3001/api/v1";
  return fetch(`${base}${path}`, { ...init, headers, cache: "no-store" });
}

/** `null` means the session is over. Throws if the API could not answer, so nobody is logged out by an outage. */
export async function refreshSession(refreshToken: string, incoming: Headers): Promise<Session | null> {
  const response = await backendFetch("/auth/refresh", incoming, {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Refresh failed with ${response.status}`);
  return response.json();
}
