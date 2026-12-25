"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Badge, ErrorText, Modal, Table } from "@/components/data/controls";
import { toOptions } from "@/components/data/form-modal";
import { ResourcePage } from "@/components/data/resource-page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api-client";
import { toApiError } from "@/lib/errors";
import type { Warehouse, WarehouseUser } from "@/lib/types";

function Users({ warehouse }: { warehouse: Warehouse }) {
  const [open, setOpen] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const client = useQueryClient();
  const path = `admin/warehouses/${warehouse.uuid}/users`;
  const users = useQuery({ queryKey: [path], enabled: open, queryFn: async () => (await api.get<WarehouseUser[]>(path)).data });

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
      setIdentifier("");
      await client.invalidateQueries({ queryKey: [path] });
    } catch (cause) {
      setError(toApiError(cause).message);
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        Users
      </Button>
      {open && (
        <Modal title={`Users · ${warehouse.name}`} onClose={() => setOpen(false)}>
          <form
            className="mb-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => api.post(path, { identifier }));
            }}
          >
            <Input aria-label="Phone or email of an account" placeholder="Phone or email of an account" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
            <Button type="submit" disabled={!identifier.trim()}>
              Assign
            </Button>
          </form>
          <ErrorText>{error || (users.error && toApiError(users.error).message)}</ErrorText>
          <Table headers={["Name", "Contact", "Role", ""]}>
            {users.data?.map((u) => (
              <tr key={u.uuid}>
                <td>{u.name}</td>
                <td>{u.phone ?? u.email}</td>
                <td>{u.role}</td>
                <td>
                  <Button variant="destructive" size="sm" onClick={() => run(() => api.delete(`${path}/${u.uuid}`))}>
                    Remove
                  </Button>
                </td>
              </tr>
            ))}
            {!users.data?.length && (
              <tr>
                <td colSpan={4} className="text-muted-foreground">
                  {users.isPending ? "Loading…" : "No users assigned."}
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
  return (
    <ResourcePage<Warehouse>
      title="Warehouses"
      path="admin/warehouses"
      searchLabel="Search name"
      columns={[
        { header: "Name", cell: (w) => w.name },
        { header: "Province", cell: (w) => w.provinceName },
        { header: "Hub", cell: (w) => (w.isHub ? "Yes" : "—") },
        { header: "Status", cell: (w) => <Badge value={w.status} /> },
      ]}
      canEdit
      create={{ label: "New warehouse", initial: { status: "active" } }}
      fields={[
        { name: "name", label: "Name", required: true },
        { name: "provinceUuid", label: "Province", type: "select", optionsFrom: "provinces", required: true },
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
