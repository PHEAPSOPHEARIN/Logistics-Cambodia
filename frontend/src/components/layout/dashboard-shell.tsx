import Link from "next/link";
import type { User } from "@/lib/server/current-user";
import { LogoutButton } from "./logout-button";

/** `href` is left out until the page exists. */
export interface NavItem {
  label: string;
  href?: string;
}

export function DashboardShell({
  title,
  nav,
  user,
  children,
}: {
  title: string;
  nav: NavItem[];
  user: User;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="border-b bg-muted/40 p-4 md:w-56 md:border-r md:border-b-0">
        <p className="mb-4 font-semibold">{title}</p>
        <nav aria-label="Main">
          <ul className="flex flex-wrap gap-1 md:flex-col">
            {nav.map((item) => (
              <li key={item.label}>
                {item.href ? (
                  <Link href={item.href} className="block rounded-md px-3 py-2 text-sm hover:bg-muted">
                    {item.label}
                  </Link>
                ) : (
                  <span className="block px-3 py-2 text-sm text-muted-foreground">{item.label} (soon)</span>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-end gap-3 border-b px-6 py-3">
          <span className="text-sm">{user.name}</span>
          <LogoutButton />
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
