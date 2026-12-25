import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { requireUser } from "@/lib/server/current-user";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Applications" },
  { label: "Shops" },
  { label: "Warehouses" },
  { label: "Routes" },
  { label: "Vehicles" },
  { label: "Pricing" },
  { label: "Settings" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/admin");
  return (
    <DashboardShell title="DRSB Admin" nav={NAV} user={user}>
      {children}
    </DashboardShell>
  );
}
