import type { NextConfig } from 'next';

// GitHub Pages 项目页部署在子路径下，构建时设 NEXT_PUBLIC_BASE_PATH=/learn-orangeagent
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
