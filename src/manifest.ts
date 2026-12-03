import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";

export const manifest: PaperclipPluginManifestV1 = {
  id: "rigidd.antigravity-pool",
  apiVersion: 1,
  version: "1.0.0",
  displayName: "Antigravity Quotas & Pool",
  description:
    "Multi-account quota monitoring, preventive threshold failover, and pause control for Antigravity CLI.",
  author: "Nicolas Jacquemin",
  categories: ["ui", "automation"],
  capabilities: [
    "ui.sidebar.register",
    "ui.page.register",
    "ui.dashboardWidget.register",
    "ui.detailTab.register",
    "jobs.schedule",
  ],
  entrypoints: {
    worker: "./dist/worker.js",
    ui: "./dist/ui",
  },
  ui: {
    slots: [
      {
        type: "sidebar",
        id: "antigravity-quotas-nav",
        displayName: "Antigravity Quotas",
        exportName: "AntigravitySidebarEntry",
      },
      {
        type: "page",
        id: "antigravity-quotas-page",
        displayName: "Antigravity Quotas",
        exportName: "AntigravityQuotasPage",
        routePath: "antigravity-quotas",
      },
      {
        type: "dashboardWidget",
        id: "antigravity-pool-widget",
        displayName: "Antigravity Pool",
        exportName: "AntigravityPoolWidget",
      },
      {
        type: "detailTab",
        id: "antigravity-run-quotas",
        displayName: "Antigravity Quotas",
        exportName: "AntigravityRunPanel",
        entityTypes: ["agent", "run", "issue"],
      },
    ],
  },
};

export default manifest;
