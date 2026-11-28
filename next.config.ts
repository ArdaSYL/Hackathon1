import type { NextConfig } from "next";

// cacheComponents is intentionally disabled: every page is per-user and
// request-time dynamic (auth cookies). See docs/DECISIONS.md (ADR-003).
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
