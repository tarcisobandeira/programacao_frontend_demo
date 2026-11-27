import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim().replace(/\/+$/, "");

const nextConfig: NextConfig = {
  ...(basePath ? { basePath } : {}),
  allowedDevOrigins: [],
  async redirects() {
    return [
      { source: '/imagens', destination: '/imagem/pa', permanent: true },
    ]
  },
};

export default nextConfig;
