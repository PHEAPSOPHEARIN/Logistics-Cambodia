export const PAGES = ["applications", "shops", "warehouses", "routes", "vehicles", "users", "pricing", "settings"] as const;
export type PageName = (typeof PAGES)[number];
export type Level = "none" | "view" | "edit";
export type PageLevels = Record<PageName, Level>;

const ALIASES: Record<string, PageName> = { "shop-applications": "applications", "vehicle-types": "vehicles", provinces: "settings" };

/** The page an API path such as "admin/shops" belongs to. */
export function pageOfPath(path: string): PageName | undefined {
  const name = path.split("/")[1];
  return ALIASES[name] ?? PAGES.find((p) => p === name);
}

/** Whether a link such as "/admin/shops" should be shown. */
export function canSee(levels: PageLevels, href: string): boolean {
  const name = href.split("/")[2];
  if (name === "permissions") return true;
  const page = PAGES.find((p) => p === name);
  return !page || levels[page] !== "none";
}
