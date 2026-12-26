import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AssignUserDto {
  /** Phone number or email of an existing account */
  @IsString() @IsNotEmpty() @MaxLength(255)
  identifier!: string;
}
