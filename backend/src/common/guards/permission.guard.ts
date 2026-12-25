import { CanActivate, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { levelsFor, PageName } from '../permissions';

export const PAGE_KEY = 'permission-page';
export const PermissionPage = (page: PageName) => SetMetadata(PAGE_KEY, page);

/** Use after JwtAuthGuard. Reading needs `view`, anything else needs `edit`. */
@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const page = this.reflector.getAllAndOverride<PageName>(PAGE_KEY, [context.getHandler(), context.getClass()]);
    const request = context.switchToHttp().getRequest();
    const level = (await levelsFor(this.prisma, request.user.role))[page];
    return level === 'edit' || (level === 'view' && (request.method === 'GET' || request.method === 'HEAD'));
  }
}
