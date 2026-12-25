/**
 * Creates a user, or sets a new password for an existing one.
 *   npm run user:create -- <email> <password> [admin|shop]
 */
import { PrismaClient, UserRole } from '@prisma/client';
import { normalizeEmail } from '../src/modules/auth/identifiers';
import { hashPassword } from '../src/modules/auth/password';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const [rawEmail, password, role] = process.argv.slice(2);
  const validRole = role === undefined || Object.values(UserRole).includes(role as UserRole);
  if (!rawEmail?.includes('@') || !password || password.length < 8 || password.length > 72 || !validRole) {
    throw new Error('Usage: npm run user:create -- <email> <password of 8-72 characters> [admin|shop]');
  }
  const email = normalizeEmail(rawEmail);
  const passwordHash = await hashPassword(password);
  const existing = await prisma.user.findUnique({ where: { email } });

  const user = existing
    ? await prisma.user.update({
        where: { email },
        // Bumping the version signs out every session that used the old password.
        data: { password: passwordHash, role: role as UserRole | undefined, tokenVersion: { increment: 1 } },
      })
    : await prisma.user.create({
        data: { email, name: email.split('@')[0], password: passwordHash, role: (role as UserRole) ?? 'admin' },
      });

  console.log(`${existing ? 'Password updated' : 'User created'}: ${user.email} (${user.role})`);
}

main()
  .catch((error: Error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
