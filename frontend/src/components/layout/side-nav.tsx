"use client";

import {
  Building2,
  Circle,
  ClipboardList,
  LayoutDashboard,
  type LucideIcon,
  Package,
  Route,
  Settings,
  ShieldCheck,
  Store,
  Tag,
  Truck,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/components/i18n/locale-context";
import { cn } from "@/lib/utils";
import type { NavItem } from "./dashboard-shell";

const ICONS: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Applications: ClipboardList,
  Shops: Store,
  Warehouses: Building2,
  Routes: Route,
  Vehicles: Truck,
  Pricing: Tag,
  Settings,
  Orders: Package,
  Profile: User,
  Users,
  Permissions: ShieldCheck,
};

export function SideNav({ items }: { items: NavItem[] }) {
  const t = useT();
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="flex flex-wrap gap-1 md:flex-col">
        {items.map((item) => {
          const Icon = ICONS[item.label] ?? Circle;
          const active = !!item.href && pathname.startsWith(item.href);
          const base = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm";
          return (
            <li key={item.label}>
              {item.href ? (
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    base,
                    "font-medium transition-colors",
                    active
                      ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/30"
                      : "text-slate-300 hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Icon aria-hidden className="size-4" />
                  {t(item.label)}
                </Link>
              ) : (
                <span className={cn(base, "text-slate-500")}>
                  <Icon aria-hidden className="size-4" />
                  {t(item.label)} ({t("soon")})
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
