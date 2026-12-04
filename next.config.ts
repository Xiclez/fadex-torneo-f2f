import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // VPS con Docker (igual que Trascendental): server.js mínimo + node_modules trazados.
  output: "standalone",
  images: { formats: ["image/avif", "image/webp"] },
};

export default nextConfig;
