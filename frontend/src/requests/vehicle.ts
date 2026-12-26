import type { Vehicle, VehicleType } from "@/lib/types";
import { createResource } from "./resource";

export const vehicleResource = createResource<Vehicle>("admin/vehicles");
export const vehicleTypeResource = createResource<VehicleType>("admin/vehicle-types");
