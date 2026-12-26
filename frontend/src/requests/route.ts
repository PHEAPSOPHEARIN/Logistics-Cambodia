import type { Route } from "@/lib/types";
import { api } from "@/lib/api-client";
import { createResource } from "./resource";

/** The edit form holds the vehicle types as a list of ids. */
export type RouteRow = Route & { vehicleTypeUuids?: string[] };

export const routeResource = createResource<RouteRow>("admin/routes");

export async function bulkSeedRoutes() {
  return (await api.post<{ created: number }>("admin/routes/bulk-seed")).data;
}
