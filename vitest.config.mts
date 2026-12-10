import { config as loadEnv } from "dotenv";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

loadEnv({ quiet: true });

// Integration tests run against a separate database so they never touch dev data.
const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgresql://app_inventory:app_inventory@localhost:5432/app_inventory_test?schema=public";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` throws outside React Server Components; it's a no-op in tests.
      "server-only": fileURLToPath(new URL("./tests/support/empty.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    environment: "node",
    env: { DATABASE_URL: testDatabaseUrl, NODE_ENV: "test" },
    globalSetup: ["tests/support/global-setup.ts"],
    // Integration tests share one database, so run files sequentially.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
