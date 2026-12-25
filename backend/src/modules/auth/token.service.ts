import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma, User } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { AccessPayload, RefreshPayload } from './auth.types';
import { TokensDto } from './dto/auth-response.dto';

export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;
/** A just-used refresh token is still accepted this long, so parallel requests do not log the user out. */
export const ROTATION_GRACE_MS = 10_000;

const sessionKey = (sid: string) => `sid:${sid}`;

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async issue(user: User, sid: string = randomUUID()): Promise<TokensDto> {
    const payload: AccessPayload = { sub: user.uuid, sid, ver: user.tokenVersion, role: user.role };
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: ACCESS_TTL_SECONDS,
      }),
      this.jwt.signAsync(
        { ...payload, jti: randomUUID() },
        { secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'), expiresIn: REFRESH_TTL_SECONDS },
      ),
    ]);
    return { accessToken, refreshToken, expiresIn: ACCESS_TTL_SECONDS };
  }

  /** Returns the user behind a live session, or throws. */
  async validateSession(payload: AccessPayload): Promise<User> {
    const [user, revoked] = await Promise.all([
      this.prisma.user.findUnique({ where: { uuid: payload.sub } }),
      this.prisma.revokedToken.findUnique({ where: { jti: sessionKey(payload.sid) } }),
    ]);
    if (!user || user.blockedAt || revoked || user.tokenVersion !== payload.ver) {
      throw new UnauthorizedException();
    }
    return user;
  }

  /** Single-use rotation. Replaying an old refresh token ends the whole session. */
  async rotate(refreshToken: string): Promise<{ user: User; tokens: TokensDto }> {
    let payload: RefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshPayload>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException();
    }
    const user = await this.validateSession(payload);

    const firstUse = await this.revoke(payload.jti, user.id, 'rotated');
    if (!firstUse) {
      const used = await this.prisma.revokedToken.findUniqueOrThrow({ where: { jti: payload.jti } });
      if (Date.now() - used.createdAt.getTime() > ROTATION_GRACE_MS) {
        await this.revokeSession(payload.sid, user.id, 'refresh_reuse');
        throw new UnauthorizedException();
      }
    }
    return { user, tokens: await this.issue(user, payload.sid) };
  }

  async revokeSession(sid: string, userId: number, reason = 'logout'): Promise<void> {
    await this.revoke(sessionKey(sid), userId, reason);
  }

  /** False if it was already revoked. The unique index on jti makes this race-safe. */
  private async revoke(jti: string, userId: number, reason: string): Promise<boolean> {
    const now = new Date();
    try {
      await this.prisma.revokedToken.create({
        data: { jti, userId, reason, revokedAt: now, expiresAt: new Date(now.getTime() + REFRESH_TTL_SECONDS * 1000) },
      });
      return true;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return false;
      throw error;
    }
  }
}
