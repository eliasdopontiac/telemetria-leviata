import pg, { type PoolClient } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import type { SessionUser } from './lib/permissions.js';

let _pool: pg.Pool | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPool(): pg.Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL não configurada.');
  }
  if (!_pool) {
    _pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30000
    });
    attachDatabasePool(_pool);
  }
  return _pool;
}

export async function withTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function withSystemTx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  return withTx(async (client) => {
    await client.query("SELECT set_config('app.cargo', 'system', true)");
    return fn(client);
  });
}

export async function withUserTx<T>(
  user: SessionUser,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  return withTx(async (client) => {
    await client.query('SET LOCAL ROLE portal_app');
    await client.query(
      `SELECT
        set_config('app.user_id', $1, true),
        set_config('app.setor_id', $2, true),
        set_config('app.subsetor', $3, true),
        set_config('app.cargo', $4, true)`,
      [user.id, user.setorId, user.subsetor, user.cargo]
    );
    return fn(client);
  });
}

export interface AuditEntry {
  atorId: string | null;
  acao: string;
  entidade: string;
  entidadeId?: string | null;
  diff?: Record<string, unknown> | null;
  ip?: string | null;
  userAgent?: string | null;
}

export async function writeAuditLog(client: PoolClient, entry: AuditEntry): Promise<void> {
  await client.query(
    `INSERT INTO audit_logs (ator_id, acao, entidade, entidade_id, diff, ip, user_agent)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)`,
    [
      entry.atorId,
      entry.acao,
      entry.entidade,
      entry.entidadeId ?? null,
      entry.diff ? JSON.stringify(entry.diff) : null,
      entry.ip ?? null,
      entry.userAgent ?? null
    ]
  );
}
