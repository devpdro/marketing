import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const api = process.env.MARKETING_API_URL ?? "http://127.0.0.1:8011/api";
    return [
      { source: "/api/auth/:path*", destination: `${api}/auth/:path*` },
      { source: "/api/clients/:path*", destination: `${api}/clients/:path*` },
      { source: "/api/clients", destination: `${api}/clients` },
    ];
  },
};

export default nextConfig;
