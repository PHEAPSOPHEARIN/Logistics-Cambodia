import { BadRequestException, Body, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { PartialType } from '@nestjs/swagger';
import { ActiveStatus, Prisma, VehicleStatus } from '@prisma/client';
import { IsBoolean, IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PageQuery, pageArgs, toPage } from '../../common/pagination/page';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import type { AuthUser } from '../auth/auth.types';
import { userWhere } from '../auth/identifiers';

class VehicleTypeDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  name!: string;

  @IsOptional() @IsString() @MaxLength(500)
  description?: string;

  @IsOptional() @IsString() @MaxLength(100)
  capacityDescription?: string;

  @IsEnum(ActiveStatus)
  status!: ActiveStatus;
}
class UpdateVehicleTypeDto extends PartialType(VehicleTypeDto, { skipNullProperties: false }) {}

class VehicleDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  name!: string;

  @IsUUID()
  vehicleTypeUuid!: string;

  @IsOptional() @IsString() @MaxLength(30)
  licensePlate?: string | null;

  @IsOptional() @IsUUID()
  warehouseUuid?: string | null;

  /** Phone or email of a driver account; null removes the driver */
  @IsOptional() @IsString() @MaxLength(255)
  driver?: string | null;

  @IsBoolean()
  isDefault!: boolean;

  @IsEnum(VehicleStatus)
  status!: VehicleStatus;
}
class UpdateVehicleDto extends PartialType(VehicleDto, { skipNullProperties: false }) {}

const typeView = (t: Prisma.VehicleTypeGetPayload<object>) => ({
  uuid: t.uuid,
  name: t.name,
  description: t.description,
  capacityDescription: t.capacityDescription,
  status: t.status,
});

const include = {
  vehicleType: { select: { uuid: true, name: true } },
  warehouse: { select: { uuid: true, name: true } },
  assignedDriver: { select: { name: true, phone: true, email: true } },
} satisfies Prisma.VehicleInclude;

const view = (v: Prisma.VehicleGetPayload<{ include: typeof include }>) => ({
  uuid: v.uuid,
  name: v.name,
  licensePlate: v.licensePlate,
  isDefault: v.isDefault,
  status: v.status,
  vehicleTypeUuid: v.vehicleType.uuid,
  vehicleTypeName: v.vehicleType.name,
  warehouseUuid: v.warehouse?.uuid ?? null,
  warehouseName: v.warehouse?.name ?? null,
  driver: v.assignedDriver?.phone ?? v.assignedDriver?.email ?? null,
  driverName: v.assignedDriver?.name ?? null,
});

@AdminController('vehicle-types')
class VehicleTypesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Get()
  async list(@Query() query: PageQuery) {
    const rows = await this.prisma.vehicleType.findMany({
      ...pageArgs(query),
      where: query.search ? { name: { contains: query.search } } : {},
      orderBy: { id: 'asc' },
    });
    return toPage(rows, query, typeView);
  }

  @Post()
  async create(@Body() data: VehicleTypeDto, @CurrentUser() user: AuthUser) {
    const row = await this.prisma.vehicleType.create({ data });
    await this.activity.log(user.id, 'vehicle_type.created', { type: 'vehicle_type', id: row.id }, { name: row.name });
    return typeView(row);
  }

  @Put(':uuid')
  async update(@Param('uuid', ParseUUIDPipe) uuid: string, @Body() data: UpdateVehicleTypeDto, @CurrentUser() user: AuthUser) {
    const row = await this.prisma.vehicleType.update({ where: { uuid }, data });
    await this.activity.log(user.id, 'vehicle_type.updated', { type: 'vehicle_type', id: row.id }, { name: row.name });
    return typeView(row);
  }

  @Delete(':uuid')
  @HttpCode(204)
  async remove(@Param('uuid', ParseUUIDPipe) uuid: string, @CurrentUser() user: AuthUser) {
    const row = await this.prisma.vehicleType.findUniqueOrThrow({ where: { uuid } });
    // Route links would cascade away silently, so refuse while any exist.
    const used = await this.prisma.routeVehicleType.count({ where: { vehicleTypeId: row.id } });
    if (used) throw new BadRequestException('Routes still use this vehicle type');
    await this.prisma.vehicleType.delete({ where: { id: row.id } });
    await this.activity.log(user.id, 'vehicle_type.deleted', { type: 'vehicle_type', id: row.id }, { name: row.name });
  }
}

@AdminController('vehicles')
class VehiclesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Get()
  async list(@Query() query: PageQuery) {
    const rows = await this.prisma.vehicle.findMany({
      ...pageArgs(query),
      where: query.search
        ? { OR: [{ name: { contains: query.search } }, { licensePlate: { contains: query.search } }] }
        : {},
      include,
      orderBy: { id: 'asc' },
    });
    return toPage(rows, query, view);
  }

  @Post()
  async create(@Body() dto: VehicleDto, @CurrentUser() user: AuthUser) {
    const data = await this.data(dto);
    const row = await this.prisma.vehicle.create({ data: data as Prisma.VehicleUncheckedCreateInput, include });
    await this.activity.log(user.id, 'vehicle.created', { type: 'vehicle', id: row.id }, { name: row.name });
    return view(row);
  }

  @Put(':uuid')
  async update(@Param('uuid', ParseUUIDPipe) uuid: string, @Body() dto: UpdateVehicleDto, @CurrentUser() user: AuthUser) {
    const row = await this.prisma.vehicle.update({ where: { uuid }, data: await this.data(dto), include });
    await this.activity.log(user.id, 'vehicle.updated', { type: 'vehicle', id: row.id }, { name: row.name });
    return view(row);
  }

  @Delete(':uuid')
  @HttpCode(204)
  async remove(@Param('uuid', ParseUUIDPipe) uuid: string, @CurrentUser() user: AuthUser) {
    const row = await this.prisma.vehicle.delete({ where: { uuid } });
    await this.activity.log(user.id, 'vehicle.deleted', { type: 'vehicle', id: row.id }, { name: row.name });
  }

  /** Turns public identifiers into ids. `undefined` leaves a field alone, `null` clears it. */
  private async data(dto: UpdateVehicleDto): Promise<Prisma.VehicleUncheckedUpdateInput> {
    const { vehicleTypeUuid, warehouseUuid, driver, ...data } = dto;
    const result: Prisma.VehicleUncheckedUpdateInput = { ...data };
    if (vehicleTypeUuid) {
      result.vehicleTypeId = (await this.prisma.vehicleType.findUniqueOrThrow({ where: { uuid: vehicleTypeUuid } })).id;
    }
    if (warehouseUuid !== undefined) {
      result.warehouseId = warehouseUuid
        ? (await this.prisma.warehouse.findUniqueOrThrow({ where: { uuid: warehouseUuid } })).id
        : null;
    }
    if (driver !== undefined) {
      if (!driver) result.assignedDriverId = null;
      else {
        const account = await this.prisma.user.findUnique({ where: userWhere(driver) });
        if (account?.role !== 'driver') throw new BadRequestException('No driver account has that phone or email');
        result.assignedDriverId = account.id;
      }
    }
    return result;
  }
}

@Module({ controllers: [VehicleTypesController, VehiclesController] })
export class VehiclesModule {}
