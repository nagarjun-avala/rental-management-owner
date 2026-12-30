import type { NextConfig } from "next";

const API = process.env.SERVER_API_URL ?? "http://localhost:4000";

/**
 * Security headers for every page (not the proxied /api responses, which get the server's own headers):
 * no framing by other sites (clickjacking), no MIME sniffing, no full URLs in Referer, no camera/mic APIs; location only for this site (property pin "Use my location").
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
];

const nextConfig: NextConfig = {
  // Docker builds set NEXT_OUTPUT=standalone (see Dockerfile); Vercel and `next start` keep the default output.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API}/:path*` }];
  },
  async headers() {
    return [{ source: "/((?!api/).*)", headers: securityHeaders }];
  },
  images: { unoptimized: true },
  experimental: {
    agentFeedback: true,
  },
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
};

export default nextConfig;
