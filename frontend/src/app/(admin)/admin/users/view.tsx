"use client";

import { useT } from "@/components/i18n/locale-context";
import { Badge } from "@/components/data/controls";
import { toOptions } from "@/components/data/form-modal";
import { ResourcePage } from "@/components/data/resource-page";
import type { AccountUser } from "@/lib/types";
import { userResource } from "@/requests/user";

const ROLES = toOptions(["general", "driver", "manager", "admin", "shop", "master"]);

export function Users() {
  const t = useT();
  return (
    <ResourcePage<AccountUser>
      title="Users"
      resource={userResource}
      searchLabel="Search name, phone, email"
      filters={[{ name: "role", label: "Role", options: ROLES }]}
      columns={[
        { header: "Name", cell: (u) => u.name },
        { header: "Phone", cell: (u) => u.phone ?? "—" },
        { header: "Email", cell: (u) => u.email ?? "—" },
        { header: "Role", cell: (u) => t(u.role) },
        { header: "Status", cell: (u) => <Badge value={u.blocked ? "blocked" : "active"} /> },
      ]}
      create={{ label: "Add user", initial: { role: "general", blocked: false } }}
      canEdit
      fields={[
        { name: "name", label: "Name", required: true },
        { name: "phone", label: "Phone", nullable: true },
        { name: "email", label: "Email", nullable: true },
        { name: "password", label: "Password (leave empty to keep the current one)", type: "password", nullable: true },
        { name: "role", label: "Role", type: "select", options: ROLES, required: true },
        { name: "blocked", label: "Blocked", type: "checkbox" },
      ]}
    />
  );
}
