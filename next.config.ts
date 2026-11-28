import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Отключаем cacheComponents — он конфликтует с динамическими маршрутами
  cacheComponents: false,
};

export default nextConfig;
