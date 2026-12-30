import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { attachDatabasePool } from '@vercel/functions';

declare global {
  // eslint-disable-next-line no-var
  var __kalaPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __kalaPrisma: PrismaClient | undefined;
}

function getPool(): Pool {
  if (!globalThis.__kalaPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is required');
    }
    const pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 20_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (err) => {
      console.error('[db] Unexpected idle pool error:', err.message);
    });
    attachDatabasePool(pool);
    globalThis.__kalaPool = pool;
  }
  return globalThis.__kalaPool;
}

export function getPrisma(): PrismaClient {
  if (!globalThis.__kalaPrisma) {
    const adapter = new PrismaPg(getPool());
    globalThis.__kalaPrisma = new PrismaClient({ adapter });
  }
  return globalThis.__kalaPrisma;
}
