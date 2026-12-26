import { Injectable } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { PageQuery, pageArgs } from '../../common/pagination/page';
import { PrismaService } from '../../prisma/prisma.service';
import { userWhere } from '../auth/identifiers';
import { UpdateWarehouseDto, WarehouseDto } from './dto/warehouse.dto';
import { WarehouseMember, WarehouseRepositoryInterface, WarehouseWithProvince } from './warehouses.repository.interface';

const include = { province: { select: { uuid: true, name: true } } } satisfies Prisma.WarehouseInclude;

@Injectable()
export class WarehouseRepository implements WarehouseRepositoryInterface {
  constructor(private readonly prisma: PrismaService) {}

  paginate(query: PageQuery): Promise<WarehouseWithProvince[]> {
    return this.prisma.warehouse.findMany({
      ...pageArgs(query),
      where: query.search ? { name: { contains: query.search } } : {},
      include,
      orderBy: { id: 'asc' },
    });
  }

  create({ provinceUuid, ...data }: WarehouseDto): Promise<WarehouseWithProvince> {
    return this.prisma.warehouse.create({
      data: { ...data, province: { connect: { uuid: provinceUuid } } },
      include,
    });
  }

  update(uuid: string, { provinceUuid, ...data }: UpdateWarehouseDto): Promise<WarehouseWithProvince> {
    return this.prisma.warehouse.update({
      where: { uuid },
      data: { ...data, ...(provinceUuid ? { province: { connect: { uuid: provinceUuid } } } : {}) },
      include,
    });
  }

  async findIdByUuid(uuid: string): Promise<number> {
    const { id } = await this.prisma.warehouse.findUniqueOrThrow({ where: { uuid }, select: { id: true } });
    return id;
  }

  findUser(identifier: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: userWhere(identifier) });
  }

  listUsers(warehouseId: number): Promise<WarehouseMember[]> {
    return this.prisma.warehouseUser.findMany({
      where: { warehouseId },
      include: { user: true },
      orderBy: { id: 'asc' },
    });
  }

  async addUser(warehouseId: number, userId: number): Promise<void> {
    await this.prisma.warehouseUser.create({ data: { warehouseId, userId, assignedAt: new Date() } });
  }

  async removeUser(warehouseId: number, userUuid: string): Promise<void> {
    await this.prisma.warehouseUser.deleteMany({ where: { warehouseId, user: { uuid: userUuid } } });
  }
}
