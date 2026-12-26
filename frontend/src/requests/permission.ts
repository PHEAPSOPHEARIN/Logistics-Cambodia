import { api } from "@/lib/api-client";
import type { PageLevels } from "@/lib/permissions";

export interface RoleAccess {
  role: "admin" | "manager";
  editable: boolean;
  pages: PageLevels;
}

export async function getRoleAccess() {
  return (await api.get<RoleAccess[]>("admin/permissions")).data;
}

export const updateRoleAccess = (role: string, pages: PageLevels) => api.put(`admin/permissions/${role}`, pages);
