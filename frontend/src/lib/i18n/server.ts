import { cookies } from "next/headers";
import { LOCALE_COOKIE, toLocale, translate } from "./translate";

export async function getLocale() {
  return toLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}

/** Translator for server components. */
export async function getT() {
  const locale = await getLocale();
  return (text: string, params?: Record<string, string | number>) => translate(locale, text, params);
}

/** Browser tab title for a page. */
export async function pageTitle(name: string) {
  const t = await getT();
  return { title: `${t(name)} · ${t("Logistics")}` };
}
