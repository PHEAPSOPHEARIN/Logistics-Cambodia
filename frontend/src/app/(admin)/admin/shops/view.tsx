"use client";

import { useT } from "@/components/i18n/locale-context";
import { Badge } from "@/components/data/controls";
import { toOptions } from "@/components/data/form-modal";
import { ResourcePage } from "@/components/data/resource-page";
import type { Shop } from "@/lib/types";
import { optionSources } from "@/requests/option";
import { shopResource } from "@/requests/shop";

const STATUSES = toOptions(["active", "suspended", "closed"]);

export function Shops() {
  const t = useT();
  return (
    <ResourcePage<Shop>
      title="Shops"
      resource={shopResource}
      searchLabel="Search shop name"
      filters={[{ name: "status", label: "Status", options: STATUSES }]}
      columns={[
        { header: "Shop", cell: (s) => s.name },
        { header: "Owner", cell: (s) => `${s.ownerName} · ${s.ownerPhone ?? t("no phone")}` },
        { header: "Province", cell: (s) => s.provinceName ?? "—" },
        { header: "Credit limit", cell: (s) => `$${s.creditLimitUsd.toFixed(2)}` },
        { header: "Billing", cell: (s) => t(s.billingCycle) },
        { header: "Status", cell: (s) => <Badge value={s.status} /> },
      ]}
      canEdit
      canDelete={(shop) => shop.status === "closed"}
      fields={[
        { name: "name", label: "Name", required: true },
        { name: "registrationNumber", label: "Registration number" },
        { name: "provinceUuid", label: "Province", type: "select", optionsFrom: optionSources.provinces },
        { name: "address", label: "Address", type: "textarea" },
        { name: "status", label: "Status", type: "select", options: STATUSES, required: true },
        { name: "billingCycle", label: "Billing cycle", type: "select", options: toOptions(["daily", "weekly", "monthly"]), required: true },
        { name: "creditLimitUsd", label: "Credit limit (USD)", type: "number", required: true },
        { name: "customPricing.discount_percentage", label: "Custom pricing: discount %", type: "number" },
        { name: "customPricing.base_rate", label: "Custom pricing: base rate (USD)", type: "number" },
        { name: "customPricing.cbm_rate", label: "Custom pricing: CBM rate", type: "number" },
        ...["s", "m", "l", "xl"].map((size) => ({
          name: `customPricing.size_prices.${size}`,
          label: t("Custom pricing: size {size} (USD)", { size: size.toUpperCase() }),
          type: "number" as const,
        })),
      ]}
    />
  );
}
