export const manifest = {
  id: "rigidd.antigravity-pool",
  name: "Antigravity Quotas & Pool",
  version: "1.0.0",
  description:
    "Multi-account quota monitoring, preventive threshold failover, and pause control for Antigravity CLI.",
  ui: {
    sidebar: [
      {
        id: "antigravity-quotas",
        label: "Antigravity Quotas",
        path: "/plugins/antigravity-quotas",
        icon: "Gauge",
      },
    ],
    dashboardWidgets: [
      {
        id: "antigravity-pool-summary",
        title: "Antigravity Pool",
        component: "AntigravityPoolWidget",
      },
    ],
  },
  rpc: [
    "getState",
    "listModels",
    "refreshQuotas",
    "updateAccountConfig",
    "setActiveAccount",
    "setPaused",
    "addAccount",
    "removeAccount",
  ],
};

export default manifest;
