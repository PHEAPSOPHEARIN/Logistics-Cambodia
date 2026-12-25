import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { SessionDto, UserDto } from './dto/auth-response.dto';
import { LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth.dto';
import { normalizeEmail, normalizePhone } from './identifiers';
import { hashPassword, verifyPassword } from './password';
import { PasswordResetNotifier } from './password-reset.notifier';
import { TokenService } from './token.service';

const RESET_TTL_MS = 60 * 60 * 1000;
// Compared against when the account does not exist, so timing does not reveal which accounts do.
const DUMMY_HASH = hashPassword(randomBytes(16).toString('hex'));
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export const toUserDto = (user: User): UserDto => ({
  uuid: user.uuid,
  name: user.name,
  phone: user.phone,
  email: user.email,
  role: user.role,
  mustChangePassword: user.mustChangePassword,
});

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
    private readonly notifier: PasswordResetNotifier,
  ) {}

  async register(dto: RegisterDto): Promise<SessionDto> {
    try {
      const user = await this.prisma.user.create({
        data: { name: dto.name, phone: dto.phone, email: dto.email, password: await hashPassword(dto.password) },
      });
      return this.session(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Phone or email is already registered');
      }
      throw error;
    }
  }

  async login({ identifier, password }: LoginDto): Promise<SessionDto> {
    const where = identifier.includes('@')
      ? { email: normalizeEmail(identifier) }
      : { phone: normalizePhone(identifier) };
    const user = await this.prisma.user.findUnique({ where });
    const valid = await verifyPassword(password, user?.password ?? (await DUMMY_HASH));
    if (!user?.password || !valid || user.blockedAt) {
      throw new UnauthorizedException('Wrong phone/email or password');
    }
    return this.session(user);
  }

  async refresh(refreshToken: string): Promise<SessionDto> {
    const { user, tokens } = await this.tokens.rotate(refreshToken);
    return { ...tokens, user: toUserDto(user) };
  }

  async me(userId: number): Promise<UserDto> {
    return toUserDto(await this.prisma.user.findUniqueOrThrow({ where: { id: userId } }));
  }

  /** Always succeeds, so it cannot be used to find out which emails exist. */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.blockedAt) return;
    const token = randomBytes(32).toString('hex');
    const data = { token: digest(token), createdAt: new Date() };
    await this.prisma.passwordResetToken.upsert({ where: { email }, create: { email, ...data }, update: data });
    await this.notifier.send(email, token);
  }

  async resetPassword({ email, token, password }: ResetPasswordDto): Promise<void> {
    const passwordHash = await hashPassword(password);
    await this.prisma.$transaction(async (tx) => {
      // Deleting first makes the token single-use even under concurrent requests.
      const { count } = await tx.passwordResetToken.deleteMany({
        where: { email, token: digest(token), createdAt: { gt: new Date(Date.now() - RESET_TTL_MS) } },
      });
      if (count !== 1) throw new BadRequestException('Reset token is invalid or expired');
      await tx.user.update({
        where: { email },
        data: { password: passwordHash, mustChangePassword: false, tokenVersion: { increment: 1 } },
      });
    });
  }

  private async session(user: User): Promise<SessionDto> {
    return { ...(await this.tokens.issue(user)), user: toUserDto(user) };
  }
}
