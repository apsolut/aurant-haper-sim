import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  transpilePackages: ["@aurant-haper/sim"],
  output: "standalone",
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  outputFileTracingRoot: path.join(here, "../.."),
  webpack(config) {
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
    };
    return config;
  },
  async redirects() {
    return [
      { source: "/dashboard", destination: "/app", permanent: false },
      { source: "/demo", destination: "/app?tour=demo", permanent: false },
      { source: "/firma", destination: "/world", permanent: false },
      { source: "/de", destination: "/world", permanent: false },
      { source: "/app/tickets", destination: "/app/inbox", permanent: false },
      { source: "/app/roi", destination: "/app/metrics", permanent: false },
      { source: "/app/traces", destination: "/app/feed", permanent: false },
    ];
  },
};

export default nextConfig;
