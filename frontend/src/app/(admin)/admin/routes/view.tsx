"use client";

import { Badge } from "@/components/data/controls";
import { toOptions } from "@/components/data/form-modal";
import { ResourcePage } from "@/components/data/resource-page";
import type { Route } from "@/lib/types";

// The form edits vehicle types as a list of ids.
type Row = Route & { vehicleTypeUuids?: string[] };

export function Routes() {
  return (
    <ResourcePage<Row>
      title="Routes"
      path="admin/routes"
      searchLabel="Search destination"
      filters={[
        { name: "originUuid", label: "Origin", optionsFrom: "provinces" },
        { name: "transitType", label: "Transit", options: toOptions(["local", "direct", "via_hub"]) },
      ]}
      columns={[
        { header: "Origin", cell: (r) => r.originName },
        { header: "Destination", cell: (r) => r.destinationName },
        { header: "Transit", cell: (r) => <Badge value={r.transitType} /> },
        { header: "SLA (days)", cell: (r) => r.slaDays },
        { header: "Vehicle types", cell: (r) => r.vehicleTypes.map((v) => v.name).join(", ") || "—" },
        { header: "Status", cell: (r) => <Badge value={r.status} /> },
      ]}
      canEdit
      toEditable={(r) => ({ ...r, vehicleTypeUuids: r.vehicleTypes.map((v) => v.uuid) })}
      fields={[
        { name: "slaDays", label: "SLA (days)", type: "number", required: true },
        { name: "status", label: "Status", type: "select", options: toOptions(["active", "disabled"]), required: true },
        { name: "vehicleTypeUuids", label: "Vehicle types", type: "multiselect", optionsFrom: "admin/vehicle-types?limit=100" },
      ]}
    />
  );
}
