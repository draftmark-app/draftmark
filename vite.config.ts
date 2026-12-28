// Cloudflare Workers build (vinext). The Docker/Kamal path uses `next build` and
// never reads this file.
import { existsSync } from "node:fs";
import path from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import vinext from "vinext";
import { defineConfig, type Plugin } from "vite";

// Read by next.config.ts, which vinext loads while the plugins below are built.
process.env.CF_WORKERS_BUILD ??= "1";

// `x.ts` with a sibling `x.workers.ts` is replaced by the sibling in this build.
function workersSeams(): Plugin {
  return {
    name: "draftmark:workers-seams",
    enforce: "pre",
    async resolveId(source, importer, options) {
      if (!importer || source.includes("?")) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved || resolved.external || !/(?<!\.workers)\.ts$/.test(resolved.id)) return null;
      const seam = resolved.id.replace(/\.ts$/, ".workers.ts");
      return existsSync(seam) ? seam : null;
    },
  };
}

export default defineConfig({
  environments: {
    client: {
      build: {
        // Gives scripts different names than releases before 2026-12-28, whose
        // names some browsers remember as missing (#30).
        rolldownOptions: { output: { hashCharacters: "base36" } },
      },
    },
  },
  resolve: {
    alias: {
      "@/generated/prisma": path.resolve(import.meta.dirname, "src/generated/prisma-workerd"),
    },
  },
  plugins: [
    workersSeams(),
    vinext(),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
