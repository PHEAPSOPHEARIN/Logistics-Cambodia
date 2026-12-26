import { Truck } from "lucide-react";
import { LanguageSwitch } from "@/components/i18n/language-switch";
import { getT } from "@/lib/i18n/server";
import type { User } from "@/lib/server/current-user";
import { LogoutButton } from "./logout-button";
import { SideNav } from "./side-nav";

/** `href` is left out until the page exists. */
export interface NavItem {
  label: string;
  href?: string;
}

export async function DashboardShell({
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
  const t = await getT();
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <aside className="bg-gradient-to-b from-slate-900 to-indigo-950 p-4 text-white md:sticky md:top-0 md:h-screen md:w-60 md:overflow-y-auto">
        <div className="mb-6 flex items-center gap-3 px-1">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-400 to-violet-600">
            <Truck aria-hidden className="size-5" />
          </span>
          <p className="font-semibold tracking-tight">{t(title)}</p>
        </div>
        <SideNav items={nav} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-end gap-3 border-b bg-white/80 px-6 py-3 backdrop-blur">
          <span aria-hidden className="grid size-8 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary uppercase">
            {user.name.charAt(0)}
          </span>
          <span className="text-sm font-medium">{user.name}</span>
          <LanguageSwitch />
          <LogoutButton />
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
