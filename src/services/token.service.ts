import { SignJWT, jwtVerify } from "jose";
import type { EnvConfig } from "../config/env.js";
import type { PublicUser } from "../types/index.js";

export interface AccessTokenClaims {
  sub: string;
  email: string;
  roles: PublicUser["roles"];
}

export class TokenService {
  private readonly secret: Uint8Array;

  constructor(private readonly config: EnvConfig) {
    this.secret = new TextEncoder().encode(config.JWT_SECRET);
  }

  async createAccessToken(user: PublicUser): Promise<string> {
    return new SignJWT({
      email: user.email,
      roles: user.roles,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(user.id)
      .setIssuer(this.config.JWT_ISSUER)
      .setAudience(this.config.JWT_AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(this.config.JWT_ACCESS_TOKEN_TTL)
      .sign(this.secret);
  }

  async verifyAccessToken(token: string): Promise<AccessTokenClaims> {
    const { payload } = await jwtVerify(token, this.secret, {
      issuer: this.config.JWT_ISSUER,
      audience: this.config.JWT_AUDIENCE,
    });

    if (!payload.sub || typeof payload.sub !== "string") {
      throw new Error("Token missing subject claim");
    }

    if (typeof payload.email !== "string") {
      throw new Error("Token missing email claim");
    }

    if (!Array.isArray(payload.roles)) {
      throw new Error("Token missing roles claim");
    }

    return {
      sub: payload.sub,
      email: payload.email,
      roles: payload.roles as PublicUser["roles"],
    };
  }
}
