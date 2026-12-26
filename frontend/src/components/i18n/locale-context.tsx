"use client";

import { createContext, useCallback, useContext } from "react";
import { type Locale, translate } from "@/lib/i18n/translate";

const Context = createContext<Locale>("km");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <Context.Provider value={locale}>{children}</Context.Provider>;
}

export const useLocale = () => useContext(Context);

/** Translator for client components. */
export function useT() {
  const locale = useLocale();
  return useCallback((text: string, params?: Record<string, string | number>) => translate(locale, text, params), [locale]);
}
