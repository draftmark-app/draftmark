import { bindings, defineConfig, defineWorker } from "cf/config";

// Set the variable only to run the integration tests against `start:vinext`.
const testVars =
  process.env.RATE_LIMIT_DISABLED === "1" ? { RATE_LIMIT_DISABLED: bindings.text("1") } : {};

export default defineConfig({
  worker: defineWorker({
    name: "draftmark",
    entrypoint: "./cloudflare/worker.ts",
    compatibilityDate: "2026-12-28",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DATABASE_URL: bindings.secret(),
      JWT_SECRET: bindings.secret(),
      ...testVars,
    },
  }),
});
