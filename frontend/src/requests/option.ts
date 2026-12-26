import { api } from "@/lib/api-client";

export interface Option {
  value: string;
  label: string;
}

/** Lists that fill select boxes: a plain array or a page of up to 100. */
export const optionSources = {
  provinces: "provinces",
  vehicleTypes: "admin/vehicle-types?limit=100",
  warehouses: "admin/warehouses?limit=100",
};

export async function getOptions(source: string): Promise<Option[]> {
  const { data } = await api.get(source);
  return (Array.isArray(data) ? data : data.data).map((row: { uuid: string; name: string }) => ({
    value: row.uuid,
    label: row.name,
  }));
}
