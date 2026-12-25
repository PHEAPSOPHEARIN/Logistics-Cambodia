import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export const PAGES = ['applications', 'shops', 'warehouses', 'routes', 'vehicles', 'users', 'pricing', 'settings'] as const;
export const LEVELS = ['none', 'view', 'edit'] as const;
/** Roles whose access can be changed. `master` always has everything. */
export const CONFIGURABLE_ROLES = ['admin', 'manager'] as const;

export type PageName = (typeof PAGES)[number];
export type Level = (typeof LEVELS)[number];
export type PageLevels = Record<PageName, Level>;

export const SETTING_KEY = 'role_permissions';

/** API paths under `admin/` that belong to a page with another name. */
const ALIASES: Record<string, PageName> = {
  'shop-applications': 'applications',
  'vehicle-types': 'vehicles',
  provinces: 'settings',
  activity: 'settings',
};

export function pageOf(path: string): PageName {
  const page = ALIASES[path] ?? PAGES.find((p) => p === path);
  if (!page) throw new Error(`admin/${path} has no permission page`);
  return page;
}

const all = (level: Level) => Object.fromEntries(PAGES.map((p) => [p, level])) as PageLevels;

export async function levelsFor(prisma: PrismaService, role: UserRole): Promise<PageLevels> {
  if (role === 'master') return all('edit');
  if (role !== 'admin' && role !== 'manager') return all('none');
  const row = await prisma.setting.findUnique({ where: { key: SETTING_KEY } });
  const stored = (row?.value as Partial<Record<UserRole, Partial<PageLevels>>> | null)?.[role];
  return { ...all(role === 'admin' ? 'edit' : 'none'), ...stored };
}
