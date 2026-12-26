"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LOCALE_COOKIE } from "@/lib/i18n/translate";
import { useLocale } from "./locale-context";

/** The button names the other language, in that language. */
export function LanguageSwitch({ className }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const next = locale === "km" ? "en" : "km";

  function change() {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <Button type="button" variant="outline" size="sm" lang={next} className={className} onClick={change}>
      {next === "km" ? "ភាសាខ្មែរ" : "English"}
    </Button>
  );
}
