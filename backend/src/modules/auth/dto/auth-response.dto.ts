import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';

export class UserDto {
  uuid!: string;
  name!: string;
  phone!: string | null;
  email!: string | null;
  @ApiProperty({ enum: UserRole })
  role!: UserRole;
  mustChangePassword!: boolean;
}

export class TokensDto {
  accessToken!: string;
  refreshToken!: string;
  /** Access token lifetime in seconds */
  expiresIn!: number;
}

export class SessionDto extends TokensDto {
  user!: UserDto;
}
