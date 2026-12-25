"use client";

import { createContext, useContext } from "react";
import { type PageLevels, pageOfPath } from "@/lib/permissions";

const Context = createContext<PageLevels | null>(null);

export function PermissionsProvider({ levels, children }: { levels: PageLevels; children: React.ReactNode }) {
  return <Context.Provider value={levels}>{children}</Context.Provider>;
}

/** False only when the signed-in user may view but not change what lives at `path`. */
export function useCanWrite(path: string): boolean {
  const levels = useContext(Context);
  const page = pageOfPath(path);
  return !levels || !page || levels[page] === "edit";
}
