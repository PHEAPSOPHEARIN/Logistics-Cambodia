"use client";

import { Badge } from "@/components/data/controls";
import { toOptions } from "@/components/data/form-modal";
import { ResourcePage } from "@/components/data/resource-page";
import type { Vehicle, VehicleType } from "@/lib/types";
import { optionSources } from "@/requests/option";
import { vehicleResource, vehicleTypeResource } from "@/requests/vehicle";

export function Vehicles() {
  return (
    <div className="grid gap-8">
      <ResourcePage<Vehicle>
        title="Vehicles"
        resource={vehicleResource}
        searchLabel="Search name or plate"
        columns={[
          { header: "Name", cell: (v) => v.name },
          { header: "Plate", cell: (v) => v.licensePlate ?? "—" },
          { header: "Type", cell: (v) => v.vehicleTypeName },
          { header: "Warehouse", cell: (v) => v.warehouseName ?? "—" },
          { header: "Driver", cell: (v) => v.driverName ?? "—" },
          { header: "Status", cell: (v) => <Badge value={v.status} /> },
        ]}
        canEdit
        canDelete={() => true}
        create={{ label: "New vehicle", initial: { status: "available" } }}
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "vehicleTypeUuid", label: "Type", type: "select", optionsFrom: optionSources.vehicleTypes, required: true },
          { name: "licensePlate", label: "License plate", nullable: true },
          { name: "warehouseUuid", label: "Warehouse", type: "select", optionsFrom: optionSources.warehouses, nullable: true },
          { name: "driver", label: "Driver (phone or email of a driver account)", nullable: true },
          { name: "isDefault", label: "Default vehicle", type: "checkbox" },
          { name: "status", label: "Status", type: "select", options: toOptions(["available", "in_use", "maintenance"]), required: true },
        ]}
      />
      <ResourcePage<VehicleType>
        title="Vehicle types"
        resource={vehicleTypeResource}
        columns={[
          { header: "Name", cell: (t) => t.name },
          { header: "Capacity", cell: (t) => t.capacityDescription ?? "—" },
          { header: "Status", cell: (t) => <Badge value={t.status} /> },
        ]}
        canEdit
        canDelete={() => true}
        create={{ label: "New vehicle type", initial: { status: "active" } }}
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "description", label: "Description", type: "textarea" },
          { name: "capacityDescription", label: "Capacity" },
          { name: "status", label: "Status", type: "select", options: toOptions(["active", "disabled"]), required: true },
        ]}
      />
    </div>
  );
}
