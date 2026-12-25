import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { PermissionsProvider } from "@/components/permissions-context";
import { Providers } from "@/components/providers";
import { canSee } from "@/lib/permissions";
import { requireUser } from "@/lib/server/current-user";
import { getPermissions } from "@/lib/server/permissions";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Applications", href: "/admin/applications" },
  { label: "Shops", href: "/admin/shops" },
  { label: "Warehouses", href: "/admin/warehouses" },
  { label: "Routes", href: "/admin/routes" },
  { label: "Vehicles", href: "/admin/vehicles" },
  { label: "Users", href: "/admin/users" },
  { label: "Permissions", href: "/admin/permissions" },
  { label: "Pricing", href: "/admin/pricing" },
  { label: "Settings", href: "/admin/settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/admin");
  const levels = await getPermissions();
  const nav = NAV.filter(
    (item) => (item.label !== "Permissions" || user.role !== "manager") && canSee(levels, item.href!),
  );
  return (
    <DashboardShell title="Logistics Admin" nav={nav} user={user}>
      <PermissionsProvider levels={levels}>
        <Providers>{children}</Providers>
      </PermissionsProvider>
    </DashboardShell>
  );
}
