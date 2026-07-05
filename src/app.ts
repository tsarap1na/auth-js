import cookieParser from "cookie-parser";
import express from "express";
import type { EnvConfig } from "./config/env.js";
import { createAdminRouter } from "./routes/admin.routes.js";
import { createAuthRouter } from "./routes/auth.routes.js";
import { UserService } from "./services/user.service.js";
import { hashPassword } from "./services/password.service.js";
import { userStore } from "./stores/user.store.js";

export function createApp(config: EnvConfig) {
  const app = express();
  const userService = new UserService(config);
  
  app.use(express.json());
  app.use(cookieParser(config.SESSION_SECRET));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/auth", createAuthRouter(config, userService));
  app.use("/admin", createAdminRouter(config, userService));

  return app;
}

export async function seedAdminUser(): Promise<void> {
  const adminEmail = "admin@example.com";
  if (userStore.emailExists(adminEmail)) {
    return;
  }

  const passwordHash = await hashPassword("AdminPass123!");
  userStore.create(adminEmail, passwordHash, ["user", "admin"]);
  console.log(`Seeded admin user: ${adminEmail} (password: AdminPass123!)`);
}
