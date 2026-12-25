import { UserRole } from '@prisma/client';

export interface AuthUser {
  id: number;
  uuid: string;
  role: UserRole;
  sessionId: string;
}

export interface AccessPayload {
  sub: string; // user uuid
  sid: string; // session id, revoked on logout
  ver: number; // users.token_version
  role: UserRole; // for client-side routing; the API reads the role from the database
}

export interface RefreshPayload extends AccessPayload {
  jti: string; // single use
}
