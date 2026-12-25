import { BadRequestException, Body, ForbiddenException, Get, Module, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { PartialType } from '@nestjs/swagger';
import { Prisma, UserRole } from '@prisma/client';
import { IsBoolean, IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Email, Phone } from '../../common/dto/fields';
import { PageQuery, pageArgs, toPage } from '../../common/pagination/page';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import type { AuthUser } from '../auth/auth.types';
import { PHONE_PATTERN } from '../auth/identifiers';
import { hashPassword } from '../auth/password';

class UserFieldsDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  name!: string;

  @IsOptional() @Phone() @Matches(PHONE_PATTERN, { message: 'phone must be a valid phone number' })
  phone?: string | null;

  @IsOptional() @Email() @IsEmail()
  email?: string | null;

  /** Required for a new account; on update, empty keeps the current one */
  @IsOptional() @IsString() @MinLength(8) @MaxLength(72)
  password?: string | null;

  @IsEnum(UserRole)
  role!: UserRole;

  @IsBoolean()
  blocked!: boolean;
}
class UpdateUserDto extends PartialType(UserFieldsDto, { skipNullProperties: false }) {}

class UserQuery extends PageQuery {
  @IsOptional() @IsEnum(UserRole)
  role?: UserRole;
}

const view = (u: Prisma.UserGetPayload<object>) => ({
  uuid: u.uuid,
  name: u.name,
  phone: u.phone,
  email: u.email,
  role: u.role,
  blocked: u.blockedAt !== null,
});

@AdminController('users')
class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Get()
  async list(@Query() query: UserQuery) {
    const { search } = query;
    const rows = await this.prisma.user.findMany({
      ...pageArgs(query),
      where: {
        role: query.role,
        OR: search
          ? [{ name: { contains: search } }, { phone: { contains: search } }, { email: { contains: search } }]
          : undefined,
      },
      orderBy: { id: 'desc' },
    });
    return toPage(rows, query, view);
  }

  @Post()
  async create(@Body() { password, blocked, ...data }: UserFieldsDto, @CurrentUser() actor: AuthUser) {
    if (!data.phone && !data.email) throw new BadRequestException('Enter a phone number or an email');
    if (!password) throw new BadRequestException('A password is required for a new account');
    this.checkNewRole(data.role, actor);
    const row = await this.prisma.user.create({
      data: { ...data, password: await hashPassword(password), blockedAt: blocked ? new Date() : null },
    });
    await this.activity.log(actor.id, 'user.created', { type: 'user', id: row.id }, { name: row.name, role: row.role });
    return view(row);
  }

  @Put(':uuid')
  async update(@Param('uuid', ParseUUIDPipe) uuid: string, @Body() dto: UpdateUserDto, @CurrentUser() actor: AuthUser) {
    const { password, blocked, ...data } = dto;
    const current = await this.prisma.user.findUniqueOrThrow({
      where: { uuid },
      include: { shop: true, assignedVehicle: true },
    });
    this.checkManaged(current.role, actor);
    if (current.role === 'master' && actor.role !== 'master') {
      throw new ForbiddenException('Only a master can change a master account');
    }
    const roleChanged = data.role !== undefined && data.role !== current.role;
    const blockChanged = blocked !== undefined && blocked !== (current.blockedAt !== null);
    if (current.id === actor.id && (roleChanged || blockChanged)) {
      throw new BadRequestException('You cannot change your own role or block yourself');
    }
    if (roleChanged) {
      this.checkNewRole(data.role!, actor);
      if (current.shop && !current.shop.deletedAt) throw new BadRequestException('This account owns a shop');
      if (current.assignedVehicle) throw new BadRequestException('Remove this driver from their vehicle first');
    }
    const phone = data.phone === undefined ? current.phone : data.phone;
    const email = data.email === undefined ? current.email : data.email;
    if (!phone && !email) throw new BadRequestException('Enter a phone number or an email');

    const row = await this.prisma.user.update({
      where: { id: current.id },
      data: {
        ...data,
        ...(password ? { password: await hashPassword(password), mustChangePassword: false } : {}),
        ...(blockChanged ? { blockedAt: blocked ? new Date() : null } : {}),
        // Signs the user out everywhere.
        ...(password || roleChanged || blockChanged ? { tokenVersion: { increment: 1 } } : {}),
      },
    });
    await this.activity.log(actor.id, 'user.updated', { type: 'user', id: row.id }, { name: row.name, role: row.role });
    return view(row);
  }

  /** A manager with access to this page must not be able to take over staff accounts. */
  private checkManaged(role: UserRole, actor: AuthUser): void {
    if (actor.role === 'manager' && ['master', 'admin', 'manager'].includes(role)) {
      throw new ForbiddenException('A manager cannot manage staff accounts');
    }
  }

  private checkNewRole(role: UserRole, actor: AuthUser): void {
    this.checkManaged(role, actor);
    // Shop accounts come from approving an application, which also creates the shop.
    if (role === 'shop') throw new BadRequestException('Approve a shop application to create a shop account');
    if (role === 'master' && actor.role !== 'master') throw new ForbiddenException('Only a master can create a master');
  }
}

@Module({ controllers: [UsersController] })
export class UsersModule {}
