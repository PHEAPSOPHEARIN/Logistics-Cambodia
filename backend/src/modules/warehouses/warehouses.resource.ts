import type { WarehouseMember, WarehouseWithProvince } from './warehouses.repository.interface';

export const warehouseResource = (w: WarehouseWithProvince) => ({
  uuid: w.uuid,
  name: w.name,
  provinceUuid: w.province.uuid,
  provinceName: w.province.name,
  address: w.address,
  lat: w.lat === null ? null : Number(w.lat),
  lng: w.lng === null ? null : Number(w.lng),
  isHub: w.isHub,
  status: w.status,
});

export const warehouseUserResource = ({ user, assignedAt }: WarehouseMember) => ({
  uuid: user.uuid,
  name: user.name,
  phone: user.phone,
  email: user.email,
  role: user.role,
  assignedAt,
});
