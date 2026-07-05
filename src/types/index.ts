export type Role = "user" | "admin";

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  roles: Role[];
  createdAt: Date;
}

export interface PublicUser {
  id: string;
  email: string;
  roles: Role[];
}

export interface Session {
  id: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
}

export type AuthType = "session-cookie" | "bearer-token";

export interface AuthContext {
  user: PublicUser;
  authType: AuthType;
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    roles: user.roles,
  };
}

