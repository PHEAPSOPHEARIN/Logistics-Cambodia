import { Body, Get, Module, NotFoundException, Param, Put, UnprocessableEntityException } from '@nestjs/common';
import { IsDefined } from 'class-validator';
import { z } from 'zod';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import type { AuthUser } from '../auth/auth.types';
import { PRICING_SCHEMAS, PricingKey } from './pricing-settings.schema';

class UpdateSettingDto {
  @IsDefined()
  value!: unknown;
}

@AdminController('pricing')
class AdminPricingController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Get()
  async all() {
    const rows = await this.prisma.setting.findMany({ where: { key: { in: Object.keys(PRICING_SCHEMAS) } } });
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
  }

  @Put(':key')
  async update(@Param('key') key: string, @Body() dto: UpdateSettingDto, @CurrentUser() user: AuthUser) {
    if (!Object.hasOwn(PRICING_SCHEMAS, key)) throw new NotFoundException('Unknown setting');
    const parsed = PRICING_SCHEMAS[key as PricingKey].safeParse(dto.value);
    if (!parsed.success) {
      const message = z.prettifyError(parsed.error);
      throw new UnprocessableEntityException({ statusCode: 422, message, errors: { value: [message] } });
    }
    const value = parsed.data;
    const row = await this.prisma.setting.upsert({
      where: { key },
      create: { key, value, updatedBy: user.id },
      update: { value, updatedBy: user.id },
    });
    await this.activity.log(user.id, 'pricing.updated', { type: 'setting', id: row.id }, { key, value });
    return { key, value };
  }
}

@Module({ controllers: [AdminPricingController] })
export class PricingModule {}
