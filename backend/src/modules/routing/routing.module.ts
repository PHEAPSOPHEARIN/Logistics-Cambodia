import { BadRequestException, Body, Get, HttpCode, Module, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { ActiveStatus, Prisma, TransitType } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayUnique, IsArray, IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PageQuery, pageArgs, toPage } from '../../common/pagination/page';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import type { AuthUser } from '../auth/auth.types';
import { resolveRouteRule } from './route-rules';

class RouteQuery extends PageQuery {
  @IsOptional() @IsUUID()
  originUuid?: string;

  @IsOptional() @IsEnum(TransitType)
  transitType?: TransitType;
}

class UpdateRouteDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(30)
  slaDays?: number;

  @IsOptional() @IsEnum(ActiveStatus)
  status?: ActiveStatus;

  @IsOptional() @IsArray() @ArrayUnique() @IsUUID(undefined, { each: true })
  vehicleTypeUuids?: string[];
}

const include = {
  originProvince: { select: { name: true } },
  destinationProvince: { select: { name: true } },
  vehicleTypes: { select: { vehicleType: { select: { uuid: true, name: true } } } },
} satisfies Prisma.RouteInclude;

const view = (r: Prisma.RouteGetPayload<{ include: typeof include }>) => ({
  uuid: r.uuid,
  originName: r.originProvince.name,
  destinationName: r.destinationProvince.name,
  transitType: r.transitType,
  slaDays: r.slaDays,
  status: r.status,
  vehicleTypes: r.vehicleTypes.map((v) => v.vehicleType),
});

@AdminController('routes')
class RoutesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Get()
  async list(@Query() query: RouteQuery) {
    const rows = await this.prisma.route.findMany({
      ...pageArgs(query),
      where: {
        transitType: query.transitType,
        originProvince: query.originUuid ? { uuid: query.originUuid } : undefined,
        destinationProvince: query.search ? { name: { contains: query.search } } : undefined,
      },
      include,
      orderBy: { id: 'asc' },
    });
    return toPage(rows, query, view);
  }

  @Get(':uuid')
  async show(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return view(await this.prisma.route.findUniqueOrThrow({ where: { uuid }, include }));
  }

  @Put(':uuid')
  async update(@Param('uuid', ParseUUIDPipe) uuid: string, @Body() dto: UpdateRouteDto, @CurrentUser() user: AuthUser) {
    const { vehicleTypeUuids, ...data } = dto;
    let vehicleTypes: Prisma.RouteUpdateInput['vehicleTypes'];
    if (vehicleTypeUuids) {
      const types = await this.prisma.vehicleType.findMany({ where: { uuid: { in: vehicleTypeUuids } } });
      if (types.length !== vehicleTypeUuids.length) throw new BadRequestException('Unknown vehicle type');
      vehicleTypes = { deleteMany: {}, create: types.map((t) => ({ vehicleTypeId: t.id })) };
    }
    const row = await this.prisma.route.update({ where: { uuid }, data: { ...data, vehicleTypes }, include });
    await this.activity.log(user.id, 'route.updated', { type: 'route', id: row.id }, { ...dto });
    return view(row);
  }

  /** Creates only the province pairs that have no route yet, so edits are kept. */
  @Post('bulk-seed')
  @HttpCode(200)
  async bulkSeed(@CurrentUser() user: AuthUser) {
    const hub = await this.prisma.warehouse.findFirst({ where: { isHub: true, status: 'active' } });
    if (!hub) throw new BadRequestException('Create an active hub warehouse first');
    const provinces = await this.prisma.province.findMany();
    const { count } = await this.prisma.route.createMany({
      skipDuplicates: true,
      data: provinces.flatMap((origin) =>
        provinces.map((destination) => {
          const rule = resolveRouteRule(origin, destination);
          return {
            originProvinceId: origin.id,
            destinationProvinceId: destination.id,
            hubWarehouseId: rule.transitType === 'via_hub' ? hub.id : null,
            ...rule,
          };
        }),
      ),
    });
    await this.activity.log(user.id, 'route.bulk_seeded', undefined, { created: count });
    return { created: count };
  }
}

@Module({ controllers: [RoutesController] })
export class RoutingModule {}
