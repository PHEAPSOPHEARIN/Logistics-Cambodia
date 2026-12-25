import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';
import { validateEnv } from './config/env';
import { ActivityModule } from './modules/activity/activity.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { PricingModule } from './modules/pricing/pricing.module';
import { ProvincesModule } from './modules/provinces/provinces.module';
import { RoutingModule } from './modules/routing/routing.module';
import { ShopApplicationsModule } from './modules/shop-applications/shop-applications.module';
import { ShopsModule } from './modules/shops/shops.module';
import { UsersModule } from './modules/users/users.module';
import { VehiclesModule } from './modules/vehicles/vehicles.module';
import { WarehousesModule } from './modules/warehouses/warehouses.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthController } from './health/health.controller';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }), PrismaModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [{ ttl: 60_000, limit: 60 }],
        storage: new ThrottlerStorageRedisService(config.getOrThrow<string>('REDIS_URL')),
      }),
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ connection: { url: config.getOrThrow<string>('REDIS_URL') } }),
    }),
    AuthModule,
    ActivityModule,
    ProvincesModule,
    WarehousesModule,
    VehiclesModule,
    RoutingModule,
    PricingModule,
    ShopsModule,
    ShopApplicationsModule,
    UsersModule,
    PermissionsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
