"use client";

import { Badge } from "@/components/data/controls";
import { toOptions } from "@/components/data/form-modal";
import { ResourcePage } from "@/components/data/resource-page";
import { optionSources } from "@/requests/option";
import { routeResource, type RouteRow } from "@/requests/route";

export function Routes() {
  return (
    <ResourcePage<RouteRow>
      title="Routes"
      resource={routeResource}
      searchLabel="Search destination"
      filters={[
        { name: "originUuid", label: "Origin", optionsFrom: optionSources.provinces },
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
        { name: "vehicleTypeUuids", label: "Vehicle types", type: "multiselect", optionsFrom: optionSources.vehicleTypes },
      ]}
    />
  );
}
