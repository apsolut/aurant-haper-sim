import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
/** One flag: NEXT_PUBLIC_ARCHIVE=1 builds a static, server-less archive into out/. */
const archive = process.env.NEXT_PUBLIC_ARCHIVE === "1";

const nextConfig: NextConfig = {
  transpilePackages: ["@aurant-haper/sim"],
  output: archive ? "export" : "standalone",
  images: archive ? { unoptimized: true } : undefined,
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
  outputFileTracingRoot: path.join(here, "../.."),
  webpack(config) {
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
    };
    if (archive) {
      // No WebRTC / realtime client in the archive bundle.
      config.resolve.alias = {
        ...(config.resolve.alias || {}),
        "@/lib/voice/client$": path.join(here, "src/lib/voice/archived-client.ts"),
        [path.join(here, "src/lib/voice/client")]: path.join(here, "src/lib/voice/archived-client.ts"),
      };
    }
    return config;
  },
  // Static export cannot run redirects; the archive gets them from vercel.json.
  ...(archive ? {} : { redirects }),
};

async function redirects() {
    return [
      { source: "/dashboard", destination: "/app", permanent: false },
      { source: "/demo", destination: "/app?tour=demo", permanent: false },
      { source: "/firma", destination: "/world", permanent: false },
      { source: "/de", destination: "/world", permanent: false },
      { source: "/app/tickets", destination: "/app/inbox", permanent: false },
      { source: "/app/roi", destination: "/app/metrics", permanent: false },
      { source: "/app/traces", destination: "/app/feed", permanent: false },
    ];
}

export default nextConfig;
