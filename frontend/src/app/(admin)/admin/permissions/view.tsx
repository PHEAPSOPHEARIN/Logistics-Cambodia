"use client";

import { useT } from "@/components/i18n/locale-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { controlClass, ErrorText, Table } from "@/components/data/controls";
import { Button } from "@/components/ui/button";
import { toApiError } from "@/lib/errors";
import { type Level, type PageLevels, PAGES } from "@/lib/permissions";
import { getRoleAccess, type RoleAccess, updateRoleAccess } from "@/requests/permission";

export function PermissionsView() {
  const t = useT();
  const client = useQueryClient();
  const [changed, setChanged] = useState<Partial<Record<RoleAccess["role"], PageLevels>>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const access = useQuery({
    queryKey: ["admin/permissions"],
    queryFn: getRoleAccess,
  });
  const roles = access.data ?? [];

  async function save() {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      for (const [role, pages] of Object.entries(changed)) await updateRoleAccess(role, pages);
      await client.invalidateQueries({ queryKey: ["admin/permissions"] });
      setChanged({});
      setMessage("Saved.");
    } catch (cause) {
      setError(toApiError(cause).message);
    }
    setSaving(false);
  }

  return (
    <section className="grid gap-3">
      <h1 className="text-2xl font-semibold">{t("Permissions")}</h1>
      <p className="text-sm text-muted-foreground">
        {t("What each role can do on each page. View means read only. A master always has full access.")}
      </p>
      <ErrorText>{t(error || (access.error ? toApiError(access.error).message : ""))}</ErrorText>
      <Table headers={["Page", ...roles.map((r) => r.role)]}>
        {PAGES.map((page) => (
          <tr key={page}>
            <td className="capitalize">{t(page)}</td>
            {roles.map((r) => (
              <td key={r.role}>
                <select
                  aria-label={`${t(r.role)} ${t(page)}`}
                  className={`${controlClass} w-32`}
                  disabled={!r.editable || saving}
                  value={(changed[r.role] ?? r.pages)[page]}
                  onChange={(e) => {
                    setMessage("");
                    setChanged((old) => ({ ...old, [r.role]: { ...(old[r.role] ?? r.pages), [page]: e.target.value as Level } }));
                  }}
                >
                  <option value="none">{t("No access")}</option>
                  <option value="view">{t("View")}</option>
                  <option value="edit">{t("Edit")}</option>
                </select>
              </td>
            ))}
          </tr>
        ))}
      </Table>
      <Button className="justify-self-start" disabled={saving || !Object.keys(changed).length} onClick={save}>
        {saving ? t("Saving…") : t("Save")}
      </Button>
      {message && (
        <p role="status" className="text-sm">
          {t(message)}
        </p>
      )}
    </section>
  );
}
