import { Building2, ClipboardList, Route, Store, Tag, Truck, Users } from "lucide-react";
import Link from "next/link";
import { canSee } from "@/lib/permissions";
import { getPermissions } from "@/lib/server/permissions";
import { getT, pageTitle } from "@/lib/i18n/server";

export const generateMetadata = () => pageTitle("Dashboard");

const SHORTCUTS = [
  { href: "/admin/applications", title: "Applications", text: "Review new shop requests", icon: ClipboardList, tone: "from-amber-400 to-orange-500" },
  { href: "/admin/shops", title: "Shops", text: "Manage shop accounts", icon: Store, tone: "from-emerald-400 to-teal-600" },
  { href: "/admin/warehouses", title: "Warehouses", text: "Hubs and branches", icon: Building2, tone: "from-sky-400 to-blue-600" },
  { href: "/admin/routes", title: "Routes", text: "Province to province", icon: Route, tone: "from-indigo-400 to-violet-600" },
  { href: "/admin/vehicles", title: "Vehicles", text: "Fleet and vehicle types", icon: Truck, tone: "from-fuchsia-400 to-pink-600" },
  { href: "/admin/users", title: "Users", text: "Accounts and roles", icon: Users, tone: "from-cyan-400 to-sky-600" },
  { href: "/admin/pricing", title: "Pricing", text: "Fees and surcharges", icon: Tag, tone: "from-rose-400 to-red-600" },
];

export default async function DashboardPage() {
  const levels = await getPermissions();
  const t = await getT();
  return (
    <div className="grid gap-6">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-lg shadow-indigo-500/20">
        <h1 className="text-2xl font-semibold">{t("Dashboard")}</h1>
        <p className="mt-1 text-indigo-100">{t("Figures will appear here once the orders API is available.")}</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {SHORTCUTS.filter((s) => canSee(levels, s.href)).map(({ href, title, text, icon: Icon, tone }) => (
          <li key={href}>
            <Link href={href} className="flex items-center gap-4 rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
              <span className={`grid size-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white ${tone}`}>
                <Icon aria-hidden className="size-6" />
              </span>
              <span>
                <span className="block font-semibold">{t(title)}</span>
                <span className="block text-sm text-muted-foreground">{t(text)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
