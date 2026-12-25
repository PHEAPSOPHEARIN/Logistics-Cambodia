export interface Page<T> {
  data: T[];
  nextCursor: string | null;
}

export interface Province {
  uuid: string;
  name: string;
  slug: string;
  zone: number;
}

export interface Application {
  uuid: string;
  applicantName: string;
  phone: string;
  email: string | null;
  businessName: string;
  registrationNumber: string | null;
  provinceName: string | null;
  address: string | null;
  referralSource: string | null;
  status: "pending" | "approved" | "rejected";
  reviewNote: string | null;
  reviewedBy: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
}

export interface Shop {
  uuid: string;
  name: string;
  registrationNumber: string | null;
  address: string | null;
  provinceUuid: string | null;
  provinceName: string | null;
  ownerName: string;
  ownerPhone: string | null;
  creditLimitUsd: number;
  billingCycle: string;
  status: string;
  customPricing: Record<string, unknown> | null;
}

export interface Warehouse {
  uuid: string;
  name: string;
  provinceUuid: string;
  provinceName: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  isHub: boolean;
  status: string;
}

export interface WarehouseUser {
  uuid: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: string;
}

export interface Route {
  uuid: string;
  originName: string;
  destinationName: string;
  transitType: string;
  slaDays: number;
  status: string;
  vehicleTypes: { uuid: string; name: string }[];
}

export interface VehicleType {
  uuid: string;
  name: string;
  description: string | null;
  capacityDescription: string | null;
  status: string;
}

export interface Vehicle {
  uuid: string;
  name: string;
  licensePlate: string | null;
  isDefault: boolean;
  status: string;
  vehicleTypeUuid: string;
  vehicleTypeName: string;
  warehouseUuid: string | null;
  warehouseName: string | null;
  driver: string | null;
  driverName: string | null;
}

export interface Activity {
  id: number;
  event: string;
  properties: Record<string, unknown> | null;
  createdAt: string;
  causer: { name: string } | null;
}

export interface AccountUser {
  uuid: string;
  name: string;
  phone: string | null;
  email: string | null;
  role: string;
  blocked: boolean;
}
