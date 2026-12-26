"use client";

import { useT } from "@/components/i18n/locale-context";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useT();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
      <p>{t("Something went wrong.")}</p>
      <Button onClick={reset}>{t("Try again")}</Button>
    </main>
  );
}
