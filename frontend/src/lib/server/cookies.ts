import type { NextResponse } from "next/server";
import type { components } from "../api-types";

export const ACCESS_COOKIE = "logistics_access";
export const REFRESH_COOKIE = "logistics_refresh";
const REFRESH_MAX_AGE = 7 * 24 * 60 * 60;

export type Tokens = Pick<components["schemas"]["SessionDto"], "accessToken" | "refreshToken" | "expiresIn">;

const base = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function setSession(response: NextResponse, tokens: Tokens): void {
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, { ...base, maxAge: tokens.expiresIn });
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, { ...base, maxAge: REFRESH_MAX_AGE });
}

export function clearSession(response: NextResponse): void {
  response.cookies.set(ACCESS_COOKIE, "", { ...base, maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, "", { ...base, maxAge: 0 });
}
