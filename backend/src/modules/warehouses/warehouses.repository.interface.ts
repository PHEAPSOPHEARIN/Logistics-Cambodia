import type { Prisma, User, WarehouseUser } from '@prisma/client';
import type { PageQuery } from '../../common/pagination/page';
import type { UpdateWarehouseDto, WarehouseDto } from './dto/warehouse.dto';

export type WarehouseWithProvince = Prisma.WarehouseGetPayload<{
  include: { province: { select: { uuid: true; name: true } } };
}>;

export type WarehouseMember = WarehouseUser & { user: User };

/** An abstract class rather than an interface, so Nest can inject it. */
export abstract class WarehouseRepositoryInterface {
  abstract paginate(query: PageQuery): Promise<WarehouseWithProvince[]>;
  abstract create(data: WarehouseDto): Promise<WarehouseWithProvince>;
  abstract update(uuid: string, data: UpdateWarehouseDto): Promise<WarehouseWithProvince>;
  abstract findIdByUuid(uuid: string): Promise<number>;
  abstract findUser(identifier: string): Promise<User | null>;
  abstract listUsers(warehouseId: number): Promise<WarehouseMember[]>;
  abstract addUser(warehouseId: number, userId: number): Promise<void>;
  abstract removeUser(warehouseId: number, userUuid: string): Promise<void>;
}
