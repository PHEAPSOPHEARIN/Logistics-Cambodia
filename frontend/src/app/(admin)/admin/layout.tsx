import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { Providers } from "@/components/providers";
import { requireUser } from "@/lib/server/current-user";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Applications", href: "/admin/applications" },
  { label: "Shops", href: "/admin/shops" },
  { label: "Warehouses", href: "/admin/warehouses" },
  { label: "Routes", href: "/admin/routes" },
  { label: "Vehicles", href: "/admin/vehicles" },
  { label: "Pricing", href: "/admin/pricing" },
  { label: "Settings", href: "/admin/settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/admin");
  return (
    <DashboardShell title="Logistics Admin" nav={NAV} user={user}>
      <Providers>{children}</Providers>
    </DashboardShell>
  );
}
