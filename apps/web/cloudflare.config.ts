import { defineConfig } from "cf/config"

export default defineConfig({
  worker: {
    name: "force-gym",
    entrypoint: "../backend/src/worker.ts",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    workersDev: true,
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*", "/health"],
    },
  },
})
