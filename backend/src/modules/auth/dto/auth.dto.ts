import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { normalizeEmail, normalizePhone, PHONE_PATTERN } from '../identifiers';

// bcrypt ignores everything past 72 bytes.
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

const phone = () => Transform(({ value }) => (typeof value === 'string' ? normalizePhone(value) : value));
const email = () => Transform(({ value }) => (typeof value === 'string' ? normalizeEmail(value) : value));

export class RegisterDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  name!: string;

  @phone() @Matches(PHONE_PATTERN, { message: 'phone must be a valid phone number' })
  phone!: string;

  @IsOptional() @email() @IsEmail()
  email?: string;

  @IsString() @MinLength(PASSWORD_MIN) @MaxLength(PASSWORD_MAX)
  password!: string;
}

export class LoginDto {
  /** Phone number or email address */
  @IsString() @IsNotEmpty() @MaxLength(255)
  identifier!: string;

  @IsString() @IsNotEmpty() @MaxLength(PASSWORD_MAX)
  password!: string;
}

export class RefreshDto {
  @IsString() @IsNotEmpty()
  refreshToken!: string;
}

export class ForgotPasswordDto {
  @email() @IsEmail()
  email!: string;
}

export class ResetPasswordDto {
  @email() @IsEmail()
  email!: string;

  @IsString() @IsNotEmpty()
  token!: string;

  @IsString() @MinLength(PASSWORD_MIN) @MaxLength(PASSWORD_MAX)
  password!: string;
}
