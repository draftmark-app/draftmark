import { bindings, defineConfig, defineWorker, exports } from "cf/config";

const DATABASE = {
  production: "e24a80d2-6f3f-4cc4-87ba-aacb2619e0d1",
  // Shared by all previews. Must never hold production data.
  preview: "cb6a5818-460b-4a43-a2da-2f5590c80620",
  // Exists only locally, so a test build can't be deployed.
  test: "00000000-0000-4000-8000-000000000000",
};

// Set by `test:server:workers`.
const isTest = process.env.WORKERS_TEST === "1";

// Previews are public, so they only send email when this names the one address
// they may write to. Without it they log emails instead.
const previewEmailTo = process.env.PREVIEW_EMAIL_TO;

function emailBinding(isPreview: boolean) {
  const allowedSenderAddresses = ["login@draftmark.app", "notifications@draftmark.app"];
  if (isTest) return null;
  if (!isPreview) return bindings.sendEmail({ allowedSenderAddresses });
  if (!previewEmailTo) return null;
  return bindings.sendEmail({
    allowedSenderAddresses,
    allowedDestinationAddresses: [previewEmailTo],
  });
}

export default defineConfig(({ isPreview }) => ({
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
      DB: bindings.d1({
        id: isTest ? DATABASE.test : isPreview ? DATABASE.preview : DATABASE.production,
      }),
      EMAIL: emailBinding(isPreview),
      JWT_SECRET: bindings.secret(),
      ...(isTest && { RATE_LIMIT_DISABLED: bindings.text("1") }),
    },
    exports: {
      RateLimiter: exports.durableObject({ storage: "sqlite" }),
    },
  }),
}));
