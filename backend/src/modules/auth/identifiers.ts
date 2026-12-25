export const PHONE_PATTERN = /^\+?\d{8,15}$/;

/** Stores Cambodian numbers in local form so `+855 12 345 678` and `012345678` are one user. */
export function normalizePhone(input: string): string {
  const compact = input.replace(/[\s\-().]/g, '');
  return compact.replace(/^\+?855(?=\d{8,9}$)/, '0');
}

export function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

/** Finds an account by whichever identifier was typed. */
export const userWhere = (identifier: string): { email: string } | { phone: string } =>
  identifier.includes('@') ? { email: normalizeEmail(identifier) } : { phone: normalizePhone(identifier) };
