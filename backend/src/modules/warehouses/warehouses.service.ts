import { Injectable, NotFoundException } from '@nestjs/common';
import { PageQuery } from '../../common/pagination/page';
import { ActivityService } from '../activity/activity.service';
import { UpdateWarehouseDto, WarehouseDto } from './dto/warehouse.dto';
import { WarehouseRepositoryInterface } from './warehouses.repository.interface';

@Injectable()
export class WarehouseService {
  constructor(
    private readonly repository: WarehouseRepositoryInterface,
    private readonly activity: ActivityService,
  ) {}

  paginate(query: PageQuery) {
    return this.repository.paginate(query);
  }

  async create(data: WarehouseDto, actorId: number) {
    const warehouse = await this.repository.create(data);
    await this.activity.log(actorId, 'warehouse.created', { type: 'warehouse', id: warehouse.id }, { name: warehouse.name });
    return warehouse;
  }

  async update(uuid: string, data: UpdateWarehouseDto, actorId: number) {
    const warehouse = await this.repository.update(uuid, data);
    await this.activity.log(actorId, 'warehouse.updated', { type: 'warehouse', id: warehouse.id }, { name: warehouse.name });
    return warehouse;
  }

  async listUsers(uuid: string) {
    return this.repository.listUsers(await this.repository.findIdByUuid(uuid));
  }

  async assignUser(uuid: string, identifier: string, actorId: number): Promise<void> {
    const id = await this.repository.findIdByUuid(uuid);
    const user = await this.repository.findUser(identifier);
    if (!user) throw new NotFoundException('No account has that phone or email');
    await this.repository.addUser(id, user.id);
    await this.activity.log(actorId, 'warehouse.user_assigned', { type: 'warehouse', id }, { user: user.name });
  }

  async removeUser(uuid: string, userUuid: string, actorId: number): Promise<void> {
    const id = await this.repository.findIdByUuid(uuid);
    await this.repository.removeUser(id, userUuid);
    await this.activity.log(actorId, 'warehouse.user_removed', { type: 'warehouse', id });
  }
}
