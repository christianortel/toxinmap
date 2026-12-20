import CopyWebpackPlugin from "copy-webpack-plugin";
import type { NextConfig } from "next";

const useManagedLocalBuildMode =
  process.env.TOXINMAP_LOCAL_BUILD_PROFILE === "managed";

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://tile.openstreetmap.org https://api.maptiler.com https://basemap.nationalmap.gov",
  "font-src 'self' data:",
  "connect-src 'self' https://tile.openstreetmap.org https://nominatim.openstreetmap.org https://api.maptiler.com https://basemap.nationalmap.gov https://api.weather.gov",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  devIndicators: false,
  outputFileTracingRoot: process.cwd(),
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "toxinmap\\.com" }],
        destination: "https://www.toxinmap.com/:path*",
        permanent: true,
      },
    ];
  },
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_CESIUM_BASE_URL:
      process.env.NEXT_PUBLIC_CESIUM_BASE_URL ?? "/cesium",
  },
  typescript: {
    ignoreBuildErrors:
      process.env.TOXINMAP_SKIP_NEXT_BUILD_TYPECHECK === "true",
  },
  outputFileTracingExcludes: {
    "/*": [
      "./.local/**/*",
      "./scripts/etl/cleaned/**/*",
      "./public/data/snapshot/**/*",
    ],
    "/api/e2e/browser-result": ["./.local/**/*"],
    "/api/map-entities": ["./.local/**/*"],
  },
  experimental: useManagedLocalBuildMode
    ? {
        cpus: 1,
        workerThreads: true,
        staticGenerationMaxConcurrency: 1,
        staticGenerationMinPagesPerWorker: 10_000,
        webpackBuildWorker: false,
      }
    : undefined,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), payment=(), geolocation=(self)",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
        ],
      },
    ];
  },
  webpack: (config) => {
    config.plugins.push(
      new CopyWebpackPlugin({
        patterns: [
          {
            from: "node_modules/cesium/Build/Cesium",
            to: "../public/cesium",
          },
        ],
      }),
    );

    return config;
  },
};

export default nextConfig;
