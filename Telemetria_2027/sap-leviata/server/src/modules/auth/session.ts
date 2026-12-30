import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { isDatabaseConfigured, withSystemTx, type AuditEntry, writeAuditLog } from '../../db.js';
import type { Cargo, SessionUser } from '../../lib/permissions.js';

export const SESSION_COOKIE_NAME = 'leviata_session';
export const SESSION_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000; // 14 dias

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
      sessionTokenHash?: string;
    }
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateRandomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function isSecureCookie(): boolean {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
}

export function getClientIp(req: Request): string | null {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim() || null;
  return req.socket?.remoteAddress ?? null;
}

export function setSessionCookie(res: Response, rawToken: string): void {
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_MS
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecureCookie(),
    sameSite: 'lax',
    path: '/'
  });
}

interface MemberRow {
  id: string;
  nome: string;
  email: string | null;
  iniciais: string;
  data_nascimento: string | Date | null;
  setor_id: string;
  setor_nome: string;
  subsetor: string;
  cargo: Cargo;
  ativo: boolean;
  permissoes: Record<string, boolean> | null;
}

function mapMemberRow(row: MemberRow): SessionUser {
  const dob =
    row.data_nascimento instanceof Date
      ? row.data_nascimento.toISOString().slice(0, 10)
      : row.data_nascimento ?? null;
  return {
    id: row.id,
    nome: row.nome,
    email: row.email ?? null,
    iniciais: row.iniciais,
    dataNascimento: dob,
    setorId: row.setor_id,
    setor: row.setor_nome,
    subsetor: row.subsetor || '',
    cargo: row.cargo,
    ativo: row.ativo,
    permissoes: row.permissoes ?? {}
  };
}

export async function createSession(
  membroId: string,
  meta: { ip: string | null; userAgent: string | null },
  audit?: Omit<AuditEntry, 'atorId'>
): Promise<string> {
  const rawToken = generateRandomToken(32);
  const tokenHash = hashToken(rawToken);
  const expiraEm = new Date(Date.now() + SESSION_MAX_AGE_MS);

  await withSystemTx(async (client) => {
    await client.query(
      `INSERT INTO sessoes (id, membro_id, expira_em, ip, user_agent)
       VALUES ($1, $2, $3, $4, $5)`,
      [tokenHash, membroId, expiraEm.toISOString(), meta.ip, meta.userAgent]
    );
    if (audit) {
      await writeAuditLog(client, { ...audit, atorId: membroId, ip: meta.ip, userAgent: meta.userAgent });
    }
  });

  return rawToken;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
    if (!rawToken || typeof rawToken !== 'string') {
      res.status(401).json({ error: 'Sessão não encontrada. Faça login para continuar.' });
      return;
    }

    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Banco de dados ainda não configurado.' });
      return;
    }

    const tokenHash = hashToken(rawToken);
    const user = await withSystemTx(async (client) => {
      const { rows } = await client.query<MemberRow>(
        `SELECT
           m.id, m.nome, m.email, m.iniciais, m.data_nascimento,
           m.setor_id, s.nome AS setor_nome, m.subsetor, m.cargo,
           m.ativo, m.permissoes
         FROM sessoes ss
         JOIN membros m ON m.id = ss.membro_id
         JOIN setores s ON s.id = m.setor_id
         WHERE ss.id = $1
           AND ss.revogada_em IS NULL
           AND ss.expira_em > NOW()
           AND m.ativo = TRUE
         LIMIT 1`,
        [tokenHash]
      );
      if (rows.length === 0) return null;
      return mapMemberRow(rows[0]);
    });

    if (!user) {
      clearSessionCookie(res);
      res.status(401).json({ error: 'Sessão inválida ou expirada.' });
      return;
    }

    req.user = user;
    req.sessionTokenHash = tokenHash;
    next();
  } catch (err) {
    next(err);
  }
}
