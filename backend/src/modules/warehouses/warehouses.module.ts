import { Body, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Put, Query, NotFoundException } from '@nestjs/common';
import { PartialType } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { IsBoolean, IsIn, IsLatitude, IsLongitude, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PageQuery, pageArgs, toPage } from '../../common/pagination/page';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import type { AuthUser } from '../auth/auth.types';
import { userWhere } from '../auth/identifiers';

class WarehouseDto {
  @IsString() @IsNotEmpty() @MaxLength(150)
  name!: string;

  @IsUUID()
  provinceUuid!: string;

  @IsOptional() @IsString() @MaxLength(500)
  address?: string;

  @IsOptional() @IsLatitude()
  lat?: number;

  @IsOptional() @IsLongitude()
  lng?: number;

  @IsBoolean()
  isHub!: boolean;

  @IsIn(['active', 'inactive'])
  status!: string;
}

class UpdateWarehouseDto extends PartialType(WarehouseDto, { skipNullProperties: false }) {}

class AssignUserDto {
  /** Phone number or email of an existing account */
  @IsString() @IsNotEmpty() @MaxLength(255)
  identifier!: string;
}

const include = { province: { select: { uuid: true, name: true } } } satisfies Prisma.WarehouseInclude;
type Row = Prisma.WarehouseGetPayload<{ include: typeof include }>;

const view = (w: Row) => ({
  uuid: w.uuid,
  name: w.name,
  provinceUuid: w.province.uuid,
  provinceName: w.province.name,
  address: w.address,
  lat: w.lat === null ? null : Number(w.lat),
  lng: w.lng === null ? null : Number(w.lng),
  isHub: w.isHub,
  status: w.status,
});

@AdminController('warehouses')
class WarehousesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Get()
  async list(@Query() query: PageQuery) {
    const rows = await this.prisma.warehouse.findMany({
      ...pageArgs(query),
      where: query.search ? { name: { contains: query.search } } : {},
      include,
      orderBy: { id: 'asc' },
    });
    return toPage(rows, query, view);
  }

  @Post()
  async create(@Body() { provinceUuid, ...data }: WarehouseDto, @CurrentUser() user: AuthUser) {
    const row = await this.prisma.warehouse.create({
      data: { ...data, province: { connect: { uuid: provinceUuid } } },
      include,
    });
    await this.activity.log(user.id, 'warehouse.created', { type: 'warehouse', id: row.id }, { name: row.name });
    return view(row);
  }

  @Put(':uuid')
  async update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() { provinceUuid, ...data }: UpdateWarehouseDto,
    @CurrentUser() user: AuthUser,
  ) {
    const row = await this.prisma.warehouse.update({
      where: { uuid },
      data: { ...data, ...(provinceUuid ? { province: { connect: { uuid: provinceUuid } } } : {}) },
      include,
    });
    await this.activity.log(user.id, 'warehouse.updated', { type: 'warehouse', id: row.id }, { name: row.name });
    return view(row);
  }

  @Get(':uuid/users')
  async users(@Param('uuid', ParseUUIDPipe) uuid: string) {
    const { id } = await this.prisma.warehouse.findUniqueOrThrow({ where: { uuid } });
    const rows = await this.prisma.warehouseUser.findMany({
      where: { warehouseId: id },
      include: { user: true },
      orderBy: { id: 'asc' },
    });
    return rows.map(({ user, assignedAt }) => ({
      uuid: user.uuid,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      assignedAt,
    }));
  }

  @Post(':uuid/users')
  @HttpCode(204)
  async assign(@Param('uuid', ParseUUIDPipe) uuid: string, @Body() dto: AssignUserDto, @CurrentUser() actor: AuthUser) {
    const { id } = await this.prisma.warehouse.findUniqueOrThrow({ where: { uuid } });
    const user = await this.prisma.user.findUnique({ where: userWhere(dto.identifier) });
    if (!user) throw new NotFoundException('No account has that phone or email');
    await this.prisma.warehouseUser.create({ data: { warehouseId: id, userId: user.id, assignedAt: new Date() } });
    await this.activity.log(actor.id, 'warehouse.user_assigned', { type: 'warehouse', id }, { user: user.name });
  }

  @Delete(':uuid/users/:userUuid')
  @HttpCode(204)
  async unassign(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Param('userUuid', ParseUUIDPipe) userUuid: string,
    @CurrentUser() actor: AuthUser,
  ) {
    const { id } = await this.prisma.warehouse.findUniqueOrThrow({ where: { uuid } });
    await this.prisma.warehouseUser.deleteMany({ where: { warehouseId: id, user: { uuid: userUuid } } });
    await this.activity.log(actor.id, 'warehouse.user_removed', { type: 'warehouse', id });
  }
}

@Module({ controllers: [WarehousesController] })
export class WarehousesModule {}
