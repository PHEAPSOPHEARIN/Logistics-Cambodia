"use client";

import { useLocale, useT } from "@/components/i18n/locale-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorText, Table } from "@/components/data/controls";
import { ResourcePage } from "@/components/data/resource-page";
import { Button } from "@/components/ui/button";
import { toApiError } from "@/lib/errors";
import { dateLocale } from "@/lib/i18n/translate";
import type { Province } from "@/lib/types";
import { getActivity } from "@/requests/activity";
import { provinceResource } from "@/requests/province";
import { bulkSeedRoutes } from "@/requests/route";

export function Settings() {
  const t = useT();
  const locale = useLocale();
  const client = useQueryClient();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const activity = useQuery({
    queryKey: ["admin/activity"],
    staleTime: 0,
    queryFn: getActivity,
  });

  async function seed() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const data = await bulkSeedRoutes();
      setMessage(data.created ? t("Created {count} routes.", { count: data.created }) : t("Every province pair already has a route."));
      client.invalidateQueries({ queryKey: ["admin/activity"] });
    } catch (cause) {
      setError(toApiError(cause).message);
    }
    setBusy(false);
  }

  return (
    <div className="grid gap-8">
      <section className="grid gap-2">
        <h1 className="text-2xl font-semibold">{t("Settings")}</h1>
        <h2 className="font-medium">{t("Route seeder")}</h2>
        <p className="text-sm text-muted-foreground">{t("Adds a route for each province pair that has none. Existing routes are not changed.")}</p>
        <Button className="justify-self-start" disabled={busy} onClick={seed}>
          {t("Create missing routes")}
        </Button>
        {message && (
          <p role="status" className="text-sm">
            {message}
          </p>
        )}
        <ErrorText>{t(error)}</ErrorText>
      </section>
      <ResourcePage<Province>
        title="Province zones"
        resource={provinceResource}
        columns={[
          { header: "Province", cell: (p) => p.name },
          { header: "Zone", cell: (p) => p.zone },
        ]}
        canEdit
        fields={[{ name: "zone", label: "Zone (1 to 4)", type: "number", required: true }]}
      />
      <section className="grid gap-2">
        <h2 className="text-xl font-semibold">{t("Activity log")}</h2>
        <ErrorText>{activity.error && t(toApiError(activity.error).message)}</ErrorText>
        <Table headers={["When", "Who", "What", "Details"]}>
          {activity.data?.map((a) => (
            <tr key={a.id}>
              <td className="whitespace-nowrap">{new Date(a.createdAt).toLocaleString(dateLocale(locale))}</td>
              <td>{a.causer?.name ?? "—"}</td>
              <td>{a.event}</td>
              <td className="max-w-md truncate text-muted-foreground">{a.properties ? JSON.stringify(a.properties) : ""}</td>
            </tr>
          ))}
        </Table>
      </section>
    </div>
  );
}
