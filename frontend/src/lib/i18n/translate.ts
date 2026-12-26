import { km } from "./km";

export type Locale = "km" | "en";
export const LOCALE_COOKIE = "locale";

/** Khmer unless the user chose English. */
export const toLocale = (value: string | undefined): Locale => (value === "en" ? "en" : "km");

/** BCP 47 tag for dates and numbers. */
export const dateLocale = (locale: Locale) => (locale === "km" ? "km-KH" : "en-GB");

export function translate(locale: Locale, text: string, params: Record<string, string | number> = {}): string {
  const template = locale === "km" && Object.hasOwn(km, text) ? km[text] : text;
  return template.replace(/\{(\w+)\}/g, (match, name) => String(params[name] ?? match));
}
