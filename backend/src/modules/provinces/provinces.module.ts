import { Body, Controller, Get, Module, Param, ParseUUIDPipe, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PrismaService } from '../../prisma/prisma.service';
import { ActivityService } from '../activity/activity.service';
import type { AuthUser } from '../auth/auth.types';

class UpdateProvinceDto {
  @IsInt() @Min(1) @Max(4)
  zone!: number;
}

const SELECT = { uuid: true, name: true, slug: true, zone: true } as const;

@Controller('provinces')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
class ProvincesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.province.findMany({ select: SELECT, orderBy: { name: 'asc' } });
  }
}

@AdminController('provinces')
class AdminProvincesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  @Put(':uuid')
  async update(@Param('uuid', ParseUUIDPipe) uuid: string, @Body() dto: UpdateProvinceDto, @CurrentUser() user: AuthUser) {
    const province = await this.prisma.province.update({ where: { uuid }, data: { zone: dto.zone } });
    await this.activity.log(user.id, 'province.updated', { type: 'province', id: province.id }, { zone: dto.zone });
    return { uuid, name: province.name, slug: province.slug, zone: province.zone };
  }
}

@Module({ controllers: [ProvincesController, AdminProvincesController] })
export class ProvincesModule {}
