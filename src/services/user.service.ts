import type { EnvConfig } from "../config/env.js";
import { sessionStore } from "../stores/session.store.js";
import { userStore } from "../stores/user.store.js";
import type { PublicUser, Session } from "../types/index.js";
import { toPublicUser } from "../types/index.js";
import { hashPassword, verifyPassword } from "./password.service.js";
import { TokenService } from "./token.service.js";

export class UserService {
  private readonly tokenService: TokenService;

  constructor(private readonly config: EnvConfig) {
    this.tokenService = new TokenService(config);
  }

  async register(email: string, password: string): Promise<PublicUser> {
    const normalizedEmail = email.toLowerCase();

    if (userStore.emailExists(normalizedEmail)) {
      throw new UserServiceError("Email already registered", 409);
    }

    const passwordHash = await hashPassword(password);
    const user = userStore.create(normalizedEmail, passwordHash);
    return toPublicUser(user);
  }

  async authenticate(email: string, password: string): Promise<PublicUser> {
    const normalizedEmail = email.toLowerCase();
    const user = userStore.findByEmail(normalizedEmail);

    if (!user) {
      throw new UserServiceError("Invalid email or password", 401);
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new UserServiceError("Invalid email or password", 401);
    }

    return toPublicUser(user);
  }

  createBrowserSession(userId: string): Session {
    return sessionStore.create(userId, this.config.SESSION_TTL_HOURS);
  }

  async createApiAccessToken(user: PublicUser): Promise<string> {
    return this.tokenService.createAccessToken(user);
  }

  getUserById(userId: string): PublicUser | undefined {
    const user = userStore.findById(userId);
    return user ? toPublicUser(user) : undefined;
  }

  getSession(sessionId: string): Session | undefined {
    return sessionStore.findById(sessionId);
  }

  invalidateSession(sessionId: string): void {
    sessionStore.delete(sessionId);
  }

  async verifyBearerToken(token: string): Promise<PublicUser> {
    try {
      const claims = await this.tokenService.verifyAccessToken(token);
      return {
        id: claims.sub,
        email: claims.email,
        roles: claims.roles,
      };
    } catch {
      throw new UserServiceError("Invalid or expired access token", 401);
    }
  }

  listUsers(): PublicUser[] {
    return userStore.listAll().map(toPublicUser);
  }
}

export class UserServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "UserServiceError";
  }
}
