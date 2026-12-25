import { applyDecorators, Controller, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from './roles.decorator';

/** `admin/<path>`: signed in, admin role, 300 requests a minute. */
export const AdminController = (path: string) =>
  applyDecorators(
    Controller(`admin/${path}`),
    ApiBearerAuth(),
    UseGuards(JwtAuthGuard, RolesGuard, ThrottlerGuard),
    Roles('admin'),
    Throttle({ default: { limit: 300, ttl: 60_000 } }),
  );
