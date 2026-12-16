import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  distDir: process.env.ONEMOREREP_NEXT_DIST_DIR || ".next",
  images: { unoptimized: true },
  async rewrites() {
    if (process.env.NODE_ENV !== "development") return [];
    const apiBase = process.env.ONEMOREREP_LOCAL_API_URL || "http://127.0.0.1:8000";
    return [{ source: "/api/:path*", destination: `${apiBase}/api/:path*` }];
  },
};

export default nextConfig;
