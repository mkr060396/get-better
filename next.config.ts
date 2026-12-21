import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Extra instructions to the browser, sent along with every response.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Don't guess file types: treat a file only as what we say it is.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Nobody may show this app inside a frame on their own site.
          { key: "X-Frame-Options", value: "DENY" },
          // Links to other sites only reveal our domain, never the full address.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          // Always check for a new service worker, so an old one can't get stuck
          // on the phone after an update.
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
