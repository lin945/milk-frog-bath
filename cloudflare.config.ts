import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "milk-frog-bath",
    compatibilityDate: "2026-12-09",
    domains: ["ns.bilibili.asia"],
    workersDev: false,
    assets: { notFoundHandling: "none" },
    observability: { enabled: true, traces: { enabled: true } },
  },
});
