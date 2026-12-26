"use client";

import { useT } from "@/components/i18n/locale-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Badge, ErrorText, Modal, Table } from "@/components/data/controls";
import { toOptions } from "@/components/data/form-modal";
import { ResourcePage } from "@/components/data/resource-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toApiError } from "@/lib/errors";
import type { Warehouse } from "@/lib/types";
import { optionSources } from "@/requests/option";
import { assignWarehouseUser, getWarehouseUsers, removeWarehouseUser, warehouseResource } from "@/requests/warehouse";

function Users({ warehouse }: { warehouse: Warehouse }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const client = useQueryClient();
  const queryKey = ["warehouse-users", warehouse.uuid];
  const users = useQuery({ queryKey, enabled: open, queryFn: () => getWarehouseUsers(warehouse.uuid) });

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      setIdentifier("");
      await client.invalidateQueries({ queryKey });
    } catch (cause) {
      setError(toApiError(cause).message);
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {t("Users")}
      </Button>
      {open && (
        <Modal title={t("Users · {name}", { name: warehouse.name })} onClose={() => setOpen(false)}>
          <form
            className="mb-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => assignWarehouseUser(warehouse.uuid, identifier));
            }}
          >
            <Input aria-label={t("Phone or email of an account")} placeholder={t("Phone or email of an account")} value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
            <Button type="submit" disabled={!identifier.trim()}>
              {t("Assign")}
            </Button>
          </form>
          <ErrorText>{t(error || (users.error ? toApiError(users.error).message : ""))}</ErrorText>
          <Table headers={["Name", "Contact", "Role", ""]}>
            {users.data?.map((u) => (
              <tr key={u.uuid}>
                <td>{u.name}</td>
                <td>{u.phone ?? u.email}</td>
                <td>{t(u.role)}</td>
                <td>
                  <Button variant="destructive" size="sm" onClick={() => run(() => removeWarehouseUser(warehouse.uuid, u.uuid))}>
                    {t("Remove")}
                  </Button>
                </td>
              </tr>
            ))}
            {!users.data?.length && (
              <tr>
                <td colSpan={4} className="text-muted-foreground">
                  {users.isPending ? t("Loading…") : t("No users assigned.")}
                </td>
              </tr>
            )}
          </Table>
        </Modal>
      )}
    </>
  );
}

export function Warehouses() {
  const t = useT();
  return (
    <ResourcePage<Warehouse>
      title="Warehouses"
      resource={warehouseResource}
      searchLabel="Search name"
      columns={[
        { header: "Name", cell: (w) => w.name },
        { header: "Province", cell: (w) => w.provinceName },
        { header: "Hub", cell: (w) => (w.isHub ? t("Yes") : "—") },
        { header: "Status", cell: (w) => <Badge value={w.status} /> },
      ]}
      canEdit
      create={{ label: "New warehouse", initial: { status: "active" } }}
      fields={[
        { name: "name", label: "Name", required: true },
        { name: "provinceUuid", label: "Province", type: "select", optionsFrom: optionSources.provinces, required: true },
        { name: "address", label: "Address", type: "textarea" },
        { name: "lat", label: "Latitude", type: "number", nullable: true },
        { name: "lng", label: "Longitude", type: "number", nullable: true },
        { name: "isHub", label: "Hub warehouse", type: "checkbox" },
        { name: "status", label: "Status", type: "select", options: toOptions(["active", "inactive"]), required: true },
      ]}
      rowAction={(warehouse) => <Users warehouse={warehouse} />}
    />
  );
}
