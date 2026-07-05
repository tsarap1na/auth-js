import type { NextFunction, Request, Response } from "express";
import type { EnvConfig } from "../config/env.js";
import type { UserService } from "../services/user.service.js";
import type { AuthContext } from "../types/index.js";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export function createAuthenticateMiddleware(config: EnvConfig, userService: UserService) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const sessionId = req.cookies?.[config.SESSION_COOKIE_NAME] as string | undefined;
    if (sessionId) {
      const session = userService.getSession(sessionId);
      if (session) {
        const user = userService.getUserById(session.userId);
        if (user) {
          req.auth = { user, authType: "session-cookie" };
          next();
          return;
        }
      }
    }

    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice("Bearer ".length).trim();
      if (token) {
        try {
          const user = await userService.verifyBearerToken(token);
          req.auth = { user, authType: "bearer-token" };
          next();
          return;
        } catch {
          // Fall through — optional auth on this middleware; requireAuth handles 401
        }
      }
    }

    next();
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.auth) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  next();
}

export function requireRole(...roles: AuthContext["user"]["roles"]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const hasRole = req.auth.user.roles.some((role) => roles.includes(role));
    if (!hasRole) {
      res.status(403).json({ error: "Insufficient permissions" });
      return;
    }

    next();
  };
}
