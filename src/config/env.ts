import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_ISSUER: z.string().min(1, "JWT_ISSUER is required"),
  JWT_AUDIENCE: z.string().min(1, "JWT_AUDIENCE is required"),
  JWT_ACCESS_TOKEN_TTL: z.string().default("15m"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  SESSION_COOKIE_NAME: z.string().default("sid"),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().default(24),
  COOKIE_SECURE: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
});

export type EnvConfig = z.infer<typeof envSchema> & {
  isProduction: boolean;
  cookieSecure: boolean;
};

export function loadConfig(): EnvConfig {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid auth configuration:\n${details}`);
  }

  const parsed = result.data;
  const isProduction = parsed.NODE_ENV === "production";
  const cookieSecure = parsed.COOKIE_SECURE ?? isProduction;

  return {
    ...parsed,
    isProduction,
    cookieSecure, 
  };
}
