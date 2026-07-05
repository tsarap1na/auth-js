import { Router } from "express";
import type { EnvConfig } from "../config/env.js";
import {
  createAuthenticateMiddleware,
  requireAuth,
} from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { loginSchema, registerSchema } from "../schemas/auth.schemas.js";
import { UserService, UserServiceError } from "../services/user.service.js";

export function createAuthRouter(config: EnvConfig, userService: UserService): Router {
  const router = Router();
  const authenticate = createAuthenticateMiddleware(config, userService);

  router.post("/register", validateBody(registerSchema), async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await userService.register(email, password);
      res.status(201).json({ user });
    } catch (error) {
      handleServiceError(res, error);
    }
  });

  router.post("/login/browser", validateBody(loginSchema), async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await userService.authenticate(email, password);
      const session = userService.createBrowserSession(user.id);

      res.cookie(config.SESSION_COOKIE_NAME, session.id, {
        httpOnly: true,
        sameSite: "lax",
        secure: config.cookieSecure,
        expires: session.expiresAt,
        path: "/",
      });

      res.json({ user });
    } catch (error) {
      handleServiceError(res, error);
    }
  });

  router.post("/login/api", validateBody(loginSchema), async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await userService.authenticate(email, password);
      const accessToken = await userService.createApiAccessToken(user);

      res.json({
        accessToken,
        tokenType: "Bearer",
        expiresIn: config.JWT_ACCESS_TOKEN_TTL,
        user,
      });
    } catch (error) {
      handleServiceError(res, error);
    }
  });

  router.get("/me", authenticate, requireAuth, (req, res) => {
    res.json({
      user: req.auth!.user,
      authType: req.auth!.authType,
    });
  });

  router.post("/logout", authenticate, (req, res) => {
    const sessionId = req.cookies?.[config.SESSION_COOKIE_NAME] as string | undefined;

    if (sessionId) {
      userService.invalidateSession(sessionId);
    }

    res.clearCookie(config.SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: config.cookieSecure,
      path: "/",
    });

    res.json({
      message: "Logged out successfully",
      note:
        "Stateless Bearer access tokens issued before logout remain valid until they expire. " +
        "Logout only clears the browser session cookie and invalidates the server-side session.",
    });
  });

  return router;
}

function handleServiceError(res: import("express").Response, error: unknown): void {
  if (error instanceof UserServiceError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }

  console.error(error);
  res.status(500).json({ error: "Internal server error" });
}
