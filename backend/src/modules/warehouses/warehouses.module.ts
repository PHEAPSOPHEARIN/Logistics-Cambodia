import { Module } from '@nestjs/common';
import { WarehousesController } from './warehouses.controller';
import { WarehouseRepository } from './warehouses.repository';
import { WarehouseRepositoryInterface } from './warehouses.repository.interface';
import { WarehouseService } from './warehouses.service';

@Module({
  controllers: [WarehousesController],
  providers: [WarehouseService, { provide: WarehouseRepositoryInterface, useClass: WarehouseRepository }],
})
export class WarehousesModule {}
