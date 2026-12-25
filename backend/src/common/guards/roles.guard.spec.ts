import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

const check = (required: string[] | undefined, role: string | undefined) => {
  const reflector = { getAllAndOverride: () => required } as unknown as Reflector;
  const context = {
    getHandler: () => null,
    getClass: () => null,
    switchToHttp: () => ({ getRequest: () => ({ user: role ? { role } : undefined }) }),
  } as unknown as ExecutionContext;
  return new RolesGuard(reflector).canActivate(context);
};

describe('RolesGuard', () => {
  it('allows any user when no role is required', () => expect(check(undefined, 'general')).toBe(true));
  it('allows a listed role', () => expect(check(['admin'], 'admin')).toBe(true));
  it('allows master everywhere', () => expect(check(['shop'], 'master')).toBe(true));
  it('rejects other roles', () => expect(check(['admin'], 'shop')).toBe(false));
  it('rejects a missing user', () => expect(check(['admin'], undefined)).toBe(false));
});
