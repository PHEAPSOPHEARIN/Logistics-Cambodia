import { api } from "@/lib/api-client";
import type { Province } from "@/lib/types";
import { createResource } from "./resource";

/** Read from the public list, written through the admin path. */
export const provinceResource = createResource<Province>("admin/provinces", "provinces");

export async function getAllProvinces() {
  return (await api.get<Province[]>("provinces")).data;
}
