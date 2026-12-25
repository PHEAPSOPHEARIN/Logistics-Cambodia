import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { requireUser } from "@/lib/server/current-user";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/shop/dashboard" },
  { label: "Orders" },
  { label: "Pricing" },
  { label: "Profile" },
];

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/shop");
  return (
    <DashboardShell title="Logistics Shop" nav={NAV} user={user}>
      {children}
    </DashboardShell>
  );
}
