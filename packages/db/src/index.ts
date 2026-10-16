import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';

export * from './generated/prisma/client';

/**
 * Cria o PrismaClient com o driver do Postgres.
 * Use a connection string com pooling do Neon (DATABASE_URL).
 */
export function criarPrismaClient(connectionString = process.env.DATABASE_URL): PrismaClient {
  if (!connectionString) throw new Error('DATABASE_URL não definida');
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
