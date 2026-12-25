import { ApplicationStatus, ReferralSource } from '@prisma/client';
import { IsEmail, IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength, ValidateIf } from 'class-validator';
import { Email, Phone } from '../../common/dto/fields';
import { PageQuery } from '../../common/pagination/page';
import { PHONE_PATTERN } from '../auth/identifiers';

export class SubmitApplicationDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  applicantName!: string;

  @Phone() @Matches(PHONE_PATTERN, { message: 'phone must be a valid phone number' })
  phone!: string;

  @IsOptional() @Email() @IsEmail()
  email?: string;

  @IsString() @IsNotEmpty() @MaxLength(200)
  businessName!: string;

  @IsOptional() @IsString() @MaxLength(100)
  registrationNumber?: string;

  @IsOptional() @IsUUID()
  provinceUuid?: string;

  @IsOptional() @IsString() @MaxLength(500)
  address?: string;

  @IsOptional() @IsEnum(ReferralSource)
  referralSource?: ReferralSource;
}

export class ReviewApplicationDto {
  @IsIn(['approved', 'rejected'])
  status!: 'approved' | 'rejected';

  /** Required when rejecting */
  @ValidateIf((dto: ReviewApplicationDto) => dto.status === 'rejected' || dto.note !== undefined)
  @IsString({ message: 'A note is required to reject' }) @IsNotEmpty({ message: 'A note is required to reject' })
  @MaxLength(1000, { message: 'The note can be at most 1000 characters' })
  note?: string;
}

export class ApplicationQuery extends PageQuery {
  @IsOptional() @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;

  @IsOptional() @IsUUID()
  provinceUuid?: string;

  @IsOptional() @IsEnum(ReferralSource)
  referralSource?: ReferralSource;
}
