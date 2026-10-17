import path from 'node:path';
import type { NextConfig } from 'next';

const producao = process.env.NODE_ENV === 'production';
const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const apiWs = api.replace(/^http/, 'ws');

/**
 * Política de conteúdo: só carrega script e estilo do próprio site (Next precisa de inline),
 * fontes do Google, imagens de qualquer HTTPS (fotos do R2) e fala só com a nossa API.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${producao ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  `img-src 'self' data: blob: https: ${api}`,
  `connect-src 'self' ${api} ${apiWs}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const cabecalhos = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  ...(producao ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
];

const nextConfig: NextConfig = {
  transpilePackages: ['@mascate/shared'],
  // Servidor standalone para o Railway. A raiz do monorepo entra no rastreio
  // para levar junto o pacote @mascate/shared.
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: cabecalhos }];
  },
};

export default nextConfig;
