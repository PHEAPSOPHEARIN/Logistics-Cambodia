import { Body, Controller, ForbiddenException, Get, Module, NotFoundException, Param, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { IsIn } from 'class-validator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CONFIGURABLE_ROLES, Level, LEVELS, levelsFor, PageName, PageLevels, SETTING_KEY } from '../../common/permissions';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import type { AuthUser } from '../auth/auth.types';

class PageLevelsDto implements PageLevels {
  @IsIn(LEVELS) applications!: Level;
  @IsIn(LEVELS) shops!: Level;
  @IsIn(LEVELS) warehouses!: Level;
  @IsIn(LEVELS) routes!: Level;
  @IsIn(LEVELS) vehicles!: Level;
  @IsIn(LEVELS) users!: Level;
  @IsIn(LEVELS) pricing!: Level;
  @IsIn(LEVELS) settings!: Level;
}

/** A master sets admins and managers; an admin sets managers. */
const editableBy = (role: UserRole): UserRole[] =>
  role === 'master' ? [...CONFIGURABLE_ROLES] : role === 'admin' ? ['manager'] : [];

@Controller('admin/permissions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin', 'manager')
class PermissionsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Get('me')
  async mine(@CurrentUser() user: AuthUser): Promise<Record<PageName, Level>> {
    return levelsFor(this.prisma, user.role);
  }

  @Get()
  @Roles('admin')
  async all(@CurrentUser() user: AuthUser) {
    const editable = editableBy(user.role);
    return Promise.all(
      CONFIGURABLE_ROLES.map(async (role) => ({
        role,
        editable: editable.includes(role),
        pages: await levelsFor(this.prisma, role),
      })),
    );
  }

  @Put(':role')
  @Roles('admin')
  async update(@Param('role') role: string, @Body() dto: PageLevelsDto, @CurrentUser() user: AuthUser) {
    const target = CONFIGURABLE_ROLES.find((r) => r === role);
    if (!target) throw new NotFoundException('Unknown role');
    if (!editableBy(user.role).includes(target)) throw new ForbiddenException('Only a master can change admin permissions');

    const current = await this.prisma.setting.findUnique({ where: { key: SETTING_KEY } });
    const value = { ...((current?.value as object | null) ?? {}), [target]: { ...dto } };
    const row = await this.prisma.setting.upsert({
      where: { key: SETTING_KEY },
      create: { key: SETTING_KEY, value, updatedBy: user.id },
      update: { value, updatedBy: user.id },
    });
    await this.activity.log(user.id, 'permissions.updated', { type: 'setting', id: row.id }, { role: target, ...dto });
    return { role: target, pages: dto };
  }
}

@Module({ controllers: [PermissionsController] })
export class PermissionsModule {}
