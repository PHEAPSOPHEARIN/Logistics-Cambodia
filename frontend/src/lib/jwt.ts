import type { Role } from "./roles";

export interface AccessClaims {
  exp: number;
  role: Role;
}

/**
 * Reads claims WITHOUT verifying the signature. Only for choosing which page to show;
 * the API verifies every request.
 */
export function readClaims(token: string | undefined): AccessClaims | null {
  try {
    const payload = token!.split(".")[1];
    const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof claims.exp === "number" && typeof claims.role === "string" ? claims : null;
  } catch {
    return null;
  }
}

/** True if the token is still good for at least `marginSeconds`. */
export function isFresh(claims: AccessClaims | null, marginSeconds = 30, now = Date.now()): claims is AccessClaims {
  return claims !== null && claims.exp * 1000 - now > marginSeconds * 1000;
}
