import "dotenv/config";
import { createApp, seedAdminUser } from "./app.js";
import { loadConfig } from "./config/env.js";

async function main(): Promise<void> {
  const config = loadConfig();
  await seedAdminUser();
  const app = createApp(config);

  app.listen(config.PORT, () => {
    console.log(`Auth API listening on http://localhost:${config.PORT}`);
    console.log(`Environment: ${config.NODE_ENV}`);
  });
}

main().catch((error: unknown) => {
  console.error("Failed to start application:");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
