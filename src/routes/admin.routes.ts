import { Router } from "express";
import type { EnvConfig } from "../config/env.js";
import {
  createAuthenticateMiddleware,
  requireAuth,
  requireRole,
} from "../middleware/auth.middleware.js";
import type { UserService } from "../services/user.service.js";

export function createAdminRouter(config: EnvConfig, userService: UserService): Router {
  const router = Router();
  const authenticate = createAuthenticateMiddleware(config, userService);

  router.get("/users", authenticate, requireAuth, requireRole("admin"), (_req, res) => {
    const users = userService.listUsers();
    res.json({ users });
  });

  return router;
}
