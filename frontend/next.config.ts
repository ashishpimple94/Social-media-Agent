import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const authApi = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
    return {
      beforeFiles: [{ source: "/", destination: "/zorvyn-landing/index.html" }],
      afterFiles: [
      { source: "/showcase-assets/:asset", destination: "/images/:asset" },
      { source: "/api/v1/auth/google", destination: `${authApi.replace(/\/$/, "")}/api/v1/auth/google` },
      ],
      fallback: [],
    };
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
      },
      {
        protocol: "https",
        hostname: "zorvyn.metrova.in",
      },
    ],
  },
};

export default nextConfig;
