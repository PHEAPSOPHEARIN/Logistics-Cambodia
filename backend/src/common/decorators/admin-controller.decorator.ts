import { applyDecorators, Controller, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { PermissionGuard, PermissionPage } from '../guards/permission.guard';
import { RolesGuard } from '../guards/roles.guard';
import { pageOf } from '../permissions';
import { Roles } from './roles.decorator';

/** `admin/<path>`: signed in, staff role with permission for the page, 300 requests a minute. */
export const AdminController = (path: string) =>
  applyDecorators(
    Controller(`admin/${path}`),
    ApiBearerAuth(),
    UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard, ThrottlerGuard),
    Roles('admin', 'manager'),
    PermissionPage(pageOf(path)),
    Throttle({ default: { limit: 300, ttl: 60_000 } }),
  );
