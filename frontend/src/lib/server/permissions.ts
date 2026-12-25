import { cookies, headers } from "next/headers";
import type { PageLevels } from "../permissions";
import { backendFetch } from "./backend";
import { ACCESS_COOKIE } from "./cookies";

/** What the signed-in staff member may see. The API enforces it; this only shapes the menu. */
export async function getPermissions(): Promise<PageLevels> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const response = await backendFetch("/admin/permissions/me", await headers(), {
    headers: { authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`Could not load permissions (${response.status})`);
  return response.json();
}
