import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Разрешаем запросы к dev-серверу через публичный URL Cloudflare Tunnel.
  allowedDevOrigins: ["*.trycloudflare.com"],
};

export default nextConfig;
