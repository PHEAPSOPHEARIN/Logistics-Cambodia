"use client";

import { useT } from "@/components/i18n/locale-context";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const t = useT();
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    // A full load on purpose: it drops pages cached for the signed-out user.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }
  return (
    <Button variant="outline" size="sm" onClick={logout}>
      {t("Sign out")}
    </Button>
  );
}
