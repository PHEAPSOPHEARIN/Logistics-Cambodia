import { Body, Controller, Get, Module, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../auth/auth.types';
import { NotificationsModule } from '../notifications/notifications.module';
import { ApplicationsService } from './applications.service';
import { ApplicationQuery, ReviewApplicationDto, SubmitApplicationDto } from './shop-application.dto';

/** Customers can only submit and check status. */
@Controller('shop-applications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, ThrottlerGuard)
class ShopApplicationsController {
  constructor(
    private readonly applications: ApplicationsService,
    private readonly prisma: PrismaService,
  ) {}

  @Post()
  submit(@Body() dto: SubmitApplicationDto, @CurrentUser() user: AuthUser) {
    return this.applications.submit(dto, user.id);
  }

  @Get(':uuid/status')
  async status(@Param('uuid', ParseUUIDPipe) uuid: string, @CurrentUser() user: AuthUser) {
    const row = await this.prisma.shopApplication.findFirst({ where: { uuid, userId: user.id } });
    if (!row) throw new NotFoundException('Not found');
    return { uuid, status: row.status, reviewNote: row.reviewNote, reviewedAt: row.reviewedAt };
  }
}

@AdminController('shop-applications')
class AdminShopApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Get()
  list(@Query() query: ApplicationQuery) {
    return this.applications.list(query);
  }

  /** Entered by staff, for example for a walk-in. */
  @Post()
  create(@Body() dto: SubmitApplicationDto) {
    return this.applications.submit(dto, null);
  }

  @Get(':uuid')
  show(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return this.applications.show(uuid);
  }

  @Put(':uuid/review')
  review(@Param('uuid', ParseUUIDPipe) uuid: string, @Body() dto: ReviewApplicationDto, @CurrentUser() user: AuthUser) {
    return this.applications.review(uuid, dto, user.id);
  }
}

@Module({
  imports: [NotificationsModule],
  controllers: [ShopApplicationsController, AdminShopApplicationsController],
  providers: [ApplicationsService],
})
export class ShopApplicationsModule {}
