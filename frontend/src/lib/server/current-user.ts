import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { components } from "../api-types";
import { canOpen } from "../roles";
import { backendFetch } from "./backend";
import { ACCESS_COOKIE } from "./cookies";

export type User = components["schemas"]["UserDto"];

/** Asks the API who this is. Layouts use it so a forged or revoked cookie gets no page. */
export async function requireUser(area: "/admin" | "/shop"): Promise<User> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const response = await backendFetch("/auth/me", await headers(), {
    headers: { authorization: `Bearer ${token}` },
  });
  if (response.status === 401) redirect("/login?expired=1");
  if (!response.ok) throw new Error(`Could not load the current user (${response.status})`);
  const user: User = await response.json();
  if (!canOpen(user.role, area)) redirect("/login");
  return user;
}
