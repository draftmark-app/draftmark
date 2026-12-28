import { defineConfig } from "vitest/config";
import path from "path";

const src = path.resolve(import.meta.dirname, "src");
const alias = { "@": src };

export default defineConfig({
  test: {
    environment: "node",
    env: {
      DATABASE_URL:
        process.env.DATABASE_URL ||
        "postgres://draftmark:draftmark@localhost:5435/draftmark_test",
      TEST_BASE_URL: process.env.TEST_BASE_URL || "http://localhost:3333",
      // The local-only database that WORKERS_TEST binds in cloudflare.config.ts.
      TEST_D1_ID: "00000000-0000-4000-8000-000000000000",
      JWT_SECRET: process.env.JWT_SECRET || "test-jwt-secret-for-vitest",
    },
    projects: [
      {
        test: {
          name: "unit",
          include: ["src/__tests__/lib/**/*.test.ts"],
        },
        resolve: { alias },
      },
      {
        test: {
          name: "integration",
          include: ["src/__tests__/api/**/*.test.ts"],
          setupFiles: ["./src/__tests__/setup.ts"],
          fileParallelism: false,
        },
        resolve: { alias },
      },
      {
        // The same tests, against the Workers build and its local D1 database.
        test: {
          name: "integration-workers",
          include: ["src/__tests__/{api,workers}/**/*.test.ts"],
          setupFiles: ["./src/__tests__/setup.ts"],
          fileParallelism: false,
        },
        resolve: { alias: { "@/generated/prisma": `${src}/generated/prisma-d1-node`, ...alias } },
        plugins: [
          {
            name: "d1-test-client",
            enforce: "pre",
            async resolveId(source, importer) {
              const resolved = await this.resolve(source, importer, { skipSelf: true });
              return resolved?.id === `${src}/lib/prisma.ts` ? `${src}/__tests__/prisma-d1.ts` : null;
            },
          },
        ],
      },
    ],
  },
  resolve: { alias },
});
