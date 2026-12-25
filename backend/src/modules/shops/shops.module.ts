import { ConflictException, Body, Delete, Get, HttpCode, Module, Param, ParseUUIDPipe, Put, Query } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PageQuery, pageArgs, toPage } from '../../common/pagination/page';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import type { AuthUser } from '../auth/auth.types';

const STATUSES = ['active', 'suspended', 'closed'];
const CYCLES = ['daily', 'weekly', 'monthly'];

class SizePricesDto {
  @IsOptional() @IsNumber() @Min(0) s?: number;
  @IsOptional() @IsNumber() @Min(0) m?: number;
  @IsOptional() @IsNumber() @Min(0) l?: number;
  @IsOptional() @IsNumber() @Min(0) xl?: number;
}

class CustomPricingDto {
  @IsOptional() @IsNumber() @Min(0) @Max(100) discount_percentage?: number;
  @IsOptional() @IsNumber() @Min(0) base_rate?: number;
  @IsOptional() @IsNumber() @Min(0) cbm_rate?: number;
  @IsOptional() @ValidateNested() @Type(() => SizePricesDto) size_prices?: SizePricesDto;
}

class UpdateShopDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(200) name?: string;
  @IsOptional() @IsString() @MaxLength(100) registrationNumber?: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
  @IsOptional() @IsUUID() provinceUuid?: string;
  @IsOptional() @IsNumber() @Min(0) @Max(1_000_000) creditLimitUsd?: number;
  @IsOptional() @IsIn(CYCLES) billingCycle?: string;
  @IsOptional() @IsIn(STATUSES) status?: string;
  /** Replaces the editable overrides; other keys already stored are kept. */
  @IsOptional() @ValidateNested() @Type(() => CustomPricingDto) customPricing?: CustomPricingDto;
}

class ShopQuery extends PageQuery {
  @IsOptional() @IsIn(STATUSES)
  status?: string;
}

const include = {
  owner: { select: { name: true, phone: true } },
  province: { select: { uuid: true, name: true } },
} satisfies Prisma.ShopInclude;

const view = (s: Prisma.ShopGetPayload<{ include: typeof include }>) => ({
  uuid: s.uuid,
  name: s.name,
  registrationNumber: s.registrationNumber,
  address: s.address,
  provinceUuid: s.province?.uuid ?? null,
  provinceName: s.province?.name ?? null,
  ownerName: s.owner.name,
  ownerPhone: s.owner.phone,
  creditLimitUsd: Number(s.creditLimitUsd),
  billingCycle: s.billingCycle,
  status: s.status,
  customPricing: s.customPricing,
});

/** Shops are created by approving an application. */
@AdminController('shops')
class ShopsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Get()
  async list(@Query() query: ShopQuery) {
    const rows = await this.prisma.shop.findMany({
      ...pageArgs(query),
      where: {
        deletedAt: null,
        status: query.status,
        name: query.search ? { contains: query.search } : undefined,
      },
      include,
      orderBy: { id: 'desc' },
    });
    return toPage(rows, query, view);
  }

  @Get(':uuid')
  async show(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return view(await this.prisma.shop.findFirstOrThrow({ where: { uuid, deletedAt: null }, include }));
  }

  @Put(':uuid')
  async update(@Param('uuid', ParseUUIDPipe) uuid: string, @Body() dto: UpdateShopDto, @CurrentUser() user: AuthUser) {
    const { provinceUuid, customPricing, ...data } = dto;
    const current = await this.prisma.shop.findFirstOrThrow({ where: { uuid, deletedAt: null } });

    let pricing: Prisma.InputJsonValue | undefined;
    if (customPricing) {
      const { discount_percentage, base_rate, cbm_rate, size_prices, ...others } =
        (current.customPricing as Record<string, unknown> | null) ?? {};
      pricing = JSON.parse(JSON.stringify({ ...others, ...customPricing })) as Prisma.InputJsonValue;
    }
    const row = await this.prisma.shop.update({
      where: { id: current.id },
      data: {
        ...data,
        customPricing: pricing,
        ...(provinceUuid ? { province: { connect: { uuid: provinceUuid } } } : {}),
      },
      include,
    });
    await this.activity.log(user.id, 'shop.updated', { type: 'shop', id: row.id }, { name: row.name, status: row.status });
    return view(row);
  }

  /** Soft delete. The owner keeps the account but is no longer a shop. */
  @Delete(':uuid')
  @HttpCode(204)
  async remove(@Param('uuid', ParseUUIDPipe) uuid: string, @CurrentUser() user: AuthUser) {
    const shop = await this.prisma.shop.findFirstOrThrow({ where: { uuid, deletedAt: null } });
    if (shop.status !== 'closed') throw new ConflictException('Close the shop before deleting it');
    await this.prisma.$transaction([
      this.prisma.shop.update({ where: { id: shop.id }, data: { deletedAt: new Date() } }),
      this.prisma.user.updateMany({ where: { id: shop.ownerUserId, role: 'shop' }, data: { role: 'general' } }),
    ]);
    await this.activity.log(user.id, 'shop.deleted', { type: 'shop', id: shop.id }, { name: shop.name });
  }
}

@Module({ controllers: [ShopsController] })
export class ShopsModule {}
