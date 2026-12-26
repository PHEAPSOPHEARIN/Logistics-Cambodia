import { Body, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { AdminController } from '../../common/decorators/admin-controller.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PageQuery, toPage } from '../../common/pagination/page';
import type { AuthUser } from '../auth/auth.types';
import { AssignUserDto } from './dto/assign-user.dto';
import { UpdateWarehouseDto, WarehouseDto } from './dto/warehouse.dto';
import { warehouseResource, warehouseUserResource } from './warehouses.resource';
import { WarehouseService } from './warehouses.service';

@AdminController('warehouses')
export class WarehousesController {
  constructor(private readonly warehouseService: WarehouseService) {}

  @Get()
  async list(@Query() query: PageQuery) {
    return toPage(await this.warehouseService.paginate(query), query, warehouseResource);
  }

  @Post()
  async create(@Body() dto: WarehouseDto, @CurrentUser() user: AuthUser) {
    return warehouseResource(await this.warehouseService.create(dto, user.id));
  }

  @Put(':uuid')
  async update(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Body() dto: UpdateWarehouseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return warehouseResource(await this.warehouseService.update(uuid, dto, user.id));
  }

  @Get(':uuid/users')
  async users(@Param('uuid', ParseUUIDPipe) uuid: string) {
    return (await this.warehouseService.listUsers(uuid)).map(warehouseUserResource);
  }

  @Post(':uuid/users')
  @HttpCode(204)
  assign(@Param('uuid', ParseUUIDPipe) uuid: string, @Body() dto: AssignUserDto, @CurrentUser() actor: AuthUser) {
    return this.warehouseService.assignUser(uuid, dto.identifier, actor.id);
  }

  @Delete(':uuid/users/:userUuid')
  @HttpCode(204)
  unassign(
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Param('userUuid', ParseUUIDPipe) userUuid: string,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.warehouseService.removeUser(uuid, userUuid, actor.id);
  }
}
