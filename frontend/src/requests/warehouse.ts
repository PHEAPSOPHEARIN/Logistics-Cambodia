import { api } from "@/lib/api-client";
import type { Warehouse, WarehouseUser } from "@/lib/types";
import { createResource } from "./resource";

export const warehouseResource = createResource<Warehouse>("admin/warehouses");

const usersPath = (warehouseUuid: string) => `admin/warehouses/${warehouseUuid}/users`;

export async function getWarehouseUsers(warehouseUuid: string) {
  return (await api.get<WarehouseUser[]>(usersPath(warehouseUuid))).data;
}

export const assignWarehouseUser = (warehouseUuid: string, identifier: string) =>
  api.post(usersPath(warehouseUuid), { identifier });

export const removeWarehouseUser = (warehouseUuid: string, userUuid: string) =>
  api.delete(`${usersPath(warehouseUuid)}/${userUuid}`);
