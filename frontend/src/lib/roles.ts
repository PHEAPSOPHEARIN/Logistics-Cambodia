import type { components } from "./api-types";

export type Role = components["schemas"]["UserDto"]["role"];

/** Where each role lands. `null` means the role has no web dashboard. */
export function homeFor(role: Role): "/admin/dashboard" | "/shop/dashboard" | null {
  if (role === "admin" || role === "master" || role === "manager") return "/admin/dashboard";
  if (role === "shop") return "/shop/dashboard";
  return null;
}

/** The `/admin` or `/shop` area each role may open. */
export function canOpen(role: Role, pathname: string): boolean {
  const area = homeFor(role)?.split("/")[1];
  return area !== undefined && (pathname === `/${area}` || pathname.startsWith(`/${area}/`));
}
