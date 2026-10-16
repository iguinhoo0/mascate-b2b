import { config } from 'dotenv';
import path from 'node:path';
import { defineConfig } from 'prisma/config';

// O .env fica na raiz do monorepo.
config({ path: path.resolve(__dirname, '../../.env') });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // Migrations usam a conexão direta (sem pooling) do Neon.
  datasource: {
    // `prisma generate` não precisa de banco; migrate/seed exigem DIRECT_URL.
    url: process.env.DIRECT_URL ?? '',
  },
});
