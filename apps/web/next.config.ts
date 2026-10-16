import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@mascate/shared'],
  // Gera um servidor standalone para o deploy no Railway.
  output: 'standalone',
};

export default nextConfig;
