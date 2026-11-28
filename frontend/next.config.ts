import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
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
      {
        protocol: "https",
        hostname: "postpulse.metrova.in",
      },
    ],
  },
};

export default nextConfig;
