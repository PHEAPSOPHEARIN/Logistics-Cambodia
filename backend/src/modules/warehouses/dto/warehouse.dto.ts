import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsLatitude, IsLongitude, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class WarehouseDto {
  @IsString() @IsNotEmpty() @MaxLength(150)
  name!: string;

  @IsUUID()
  provinceUuid!: string;

  @IsOptional() @IsString() @MaxLength(500)
  address?: string;

  @IsOptional() @IsLatitude()
  lat?: number;

  @IsOptional() @IsLongitude()
  lng?: number;

  @IsBoolean()
  isHub!: boolean;

  @IsIn(['active', 'inactive'])
  status!: string;
}

export class UpdateWarehouseDto extends PartialType(WarehouseDto, { skipNullProperties: false }) {}
