import { Router } from 'express';
import { z } from 'zod';
import { isDatabaseConfigured, withSystemTx, writeAuditLog } from '../../db.js';
import { hasGlobalAccess, isGestaoSetor, type SessionUser } from '../../lib/permissions.js';
import { hashPassword, verifyDummyPassword, verifyPassword } from './password.js';
import {
  clearSessionCookie,
  createSession,
  generateRandomToken,
  getClientIp,
  hashToken,
  requireAuth,
  setSessionCookie
} from './session.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const INVITE_HOURS = 72;

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  senha: z.string().min(1).max(128)
});

const acceptInviteSchema = z.object({
  token: z.string().trim().min(16).max(200),
  senha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.').max(128)
});

const changePasswordSchema = z.object({
  senhaAtual: z.string().min(1).max(128),
  novaSenha: z.string().min(8, 'A nova senha precisa ter pelo menos 8 caracteres.').max(128)
});

const createInviteSchema = z.object({
  membroId: z.string().trim().min(1).max(120)
});

interface LoginMemberRow {
  id: string;
  nome: string;
  email: string;
  iniciais: string;
  data_nascimento: string | Date | null;
  setor_id: string;
  setor_nome: string;
  subsetor: string;
  cargo: SessionUser['cargo'];
  ativo: boolean;
  permissoes: Record<string, boolean> | null;
  senha_hash: string | null;
  precisa_trocar_senha: boolean;
  tentativas_falhas: number;
  bloqueado_ate: string | Date | null;
}

function toSessionUser(row: LoginMemberRow): SessionUser {
  const dob =
    row.data_nascimento instanceof Date
      ? row.data_nascimento.toISOString().slice(0, 10)
      : row.data_nascimento ?? null;
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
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

export const authRouter = Router();

authRouter.post('/auth/login', async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Banco de dados ainda não configurado.' });
      return;
    }

    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Informe um e-mail válido e sua senha.' });
      return;
    }

    const { email, senha } = parsed.data;
    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const result = await withSystemTx(async (client) => {
      const { rows } = await client.query<LoginMemberRow>(
        `SELECT
           m.id, m.nome, m.email, m.iniciais, m.data_nascimento,
           m.setor_id, s.nome AS setor_nome, m.subsetor, m.cargo,
           m.ativo, m.permissoes, m.senha_hash, m.precisa_trocar_senha,
           m.tentativas_falhas, m.bloqueado_ate
         FROM membros m
         JOIN setores s ON s.id = m.setor_id
         WHERE LOWER(m.email) = LOWER($1)
         LIMIT 1`,
        [email]
      );

      if (rows.length === 0 || !rows[0].ativo) {
        await verifyDummyPassword(senha);
        await writeAuditLog(client, {
          atorId: null,
          acao: 'auth.login_falha',
          entidade: 'auth',
          diff: { email, motivo: rows.length === 0 ? 'conta_inexistente' : 'conta_inativa' },
          ip,
          userAgent
        });
        return { kind: 'invalid' as const };
      }

      const member = rows[0];
      if (member.bloqueado_ate && new Date(member.bloqueado_ate).getTime() > Date.now()) {
        await writeAuditLog(client, {
          atorId: member.id,
          acao: 'auth.login_bloqueado',
          entidade: 'auth',
          entidadeId: member.id,
          ip,
          userAgent
        });
        return { kind: 'locked' as const };
      }

      if (!member.senha_hash) {
        await verifyDummyPassword(senha);
        await writeAuditLog(client, {
          atorId: member.id,
          acao: 'auth.login_falha',
          entidade: 'auth',
          entidadeId: member.id,
          diff: { motivo: 'senha_nao_definida' },
          ip,
          userAgent
        });
        return { kind: 'invalid' as const };
      }

      const ok = await verifyPassword(senha, member.senha_hash);
      if (!ok) {
        const nextAttempts = Number(member.tentativas_falhas || 0) + 1;
        const lock = nextAttempts >= MAX_FAILED_ATTEMPTS;
        await client.query(
          `UPDATE membros
           SET tentativas_falhas = $2,
               bloqueado_ate = CASE WHEN $3 THEN NOW() + ($4 || ' minutes')::interval ELSE bloqueado_ate END,
               atualizado_em = NOW()
           WHERE id = $1`,
          [member.id, nextAttempts, lock, String(LOCK_MINUTES)]
        );
        await writeAuditLog(client, {
          atorId: member.id,
          acao: lock ? 'auth.conta_bloqueada_temporariamente' : 'auth.login_falha',
          entidade: 'auth',
          entidadeId: member.id,
          diff: { tentativas: nextAttempts },
          ip,
          userAgent
        });
        return { kind: lock ? ('locked' as const) : ('invalid' as const) };
      }

      await client.query(
        `UPDATE membros
         SET tentativas_falhas = 0,
             bloqueado_ate = NULL,
             ultimo_login_em = NOW(),
             atualizado_em = NOW()
         WHERE id = $1`,
        [member.id]
      );

      return { kind: 'ok' as const, member };
    });

    if (result.kind === 'locked') {
      res.status(429).json({
        error: `Conta temporariamente bloqueada após várias tentativas. Tente novamente em ${LOCK_MINUTES} minutos.`
      });
      return;
    }
    if (result.kind !== 'ok' || !result.member) {
      res.status(401).json({ error: 'E-mail ou senha inválidos.' });
      return;
    }

    const member = result.member;
    const rawToken = await createSession(
      member.id,
      { ip, userAgent },
      { acao: 'auth.login', entidade: 'sessoes', entidadeId: member.id }
    );
    setSessionCookie(res, rawToken);
    res.json({
      user: toSessionUser(member),
      precisaTrocarSenha: Boolean(member.precisa_trocar_senha)
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/aceitar-convite', async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Banco de dados ainda não configurado.' });
      return;
    }

    const parsed = acceptInviteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados de convite inválidos.' });
      return;
    }

    const { token, senha } = parsed.data;
    const tokenHash = hashToken(token);
    const senhaHash = await hashPassword(senha);
    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const member = await withSystemTx(async (client) => {
      const { rows } = await client.query<LoginMemberRow>(
        `SELECT
           m.id, m.nome, m.email, m.iniciais, m.data_nascimento,
           m.setor_id, s.nome AS setor_nome, m.subsetor, m.cargo,
           m.ativo, m.permissoes, m.senha_hash, m.precisa_trocar_senha,
           m.tentativas_falhas, m.bloqueado_ate
         FROM membros m
         JOIN setores s ON s.id = m.setor_id
         WHERE m.ativo = TRUE
           AND m.convite_token_hash = $1
           AND m.convite_expira_em > NOW()
         LIMIT 1`,
        [tokenHash]
      );
      if (rows.length === 0) return null;

      await client.query(
        `UPDATE membros
         SET senha_hash = $2,
             precisa_trocar_senha = FALSE,
             convite_token_hash = NULL,
             convite_expira_em = NULL,
             tentativas_falhas = 0,
             bloqueado_ate = NULL,
             ultimo_login_em = NOW(),
             atualizado_em = NOW()
         WHERE id = $1`,
        [rows[0].id, senhaHash]
      );

      await writeAuditLog(client, {
        atorId: rows[0].id,
        acao: 'auth.convite_aceito',
        entidade: 'membros',
        entidadeId: rows[0].id,
        ip,
        userAgent
      });
      return rows[0];
    });

    if (!member) {
      res.status(400).json({ error: 'Convite inválido ou expirado. Peça um novo link ao Capitão ou Líder.' });
      return;
    }

    const rawToken = await createSession(member.id, { ip, userAgent });
    setSessionCookie(res, rawToken);
    res.json({ user: toSessionUser(member) });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/alterar-senha', requireAuth, async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const ok = await withSystemTx(async (client) => {
      const { rows } = await client.query<{ senha_hash: string | null }>(
        'SELECT senha_hash FROM membros WHERE id = $1 AND ativo = TRUE LIMIT 1',
        [user.id]
      );
      if (rows.length === 0 || !rows[0].senha_hash) return false;
      const valid = await verifyPassword(parsed.data.senhaAtual, rows[0].senha_hash);
      if (!valid) return false;

      const novaHash = await hashPassword(parsed.data.novaSenha);
      await client.query(
        `UPDATE membros
         SET senha_hash = $2, precisa_trocar_senha = FALSE, atualizado_em = NOW()
         WHERE id = $1`,
        [user.id, novaHash]
      );
      await client.query(
        `UPDATE sessoes
         SET revogada_em = NOW()
         WHERE membro_id = $1 AND id <> $2 AND revogada_em IS NULL`,
        [user.id, req.sessionTokenHash ?? '']
      );
      await writeAuditLog(client, {
        atorId: user.id,
        acao: 'auth.senha_alterada',
        entidade: 'membros',
        entidadeId: user.id,
        ip,
        userAgent
      });
      return true;
    });

    if (!ok) {
      res.status(401).json({ error: 'Senha atual incorreta.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/convites', requireAuth, async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    if (!hasGlobalAccess(user) && !isGestaoSetor(user)) {
      res.status(403).json({ error: 'Sem permissão para gerar convites.' });
      return;
    }

    const parsed = createInviteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Informe um membro válido.' });
      return;
    }

    const rawInvite = generateRandomToken(32);
    const inviteHash = hashToken(rawInvite);
    const expiraEm = new Date(Date.now() + INVITE_HOURS * 60 * 60 * 1000);
    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const status = await withSystemTx(async (client) => {
      const { rows } = await client.query<{ id: string; setor_id: string; ativo: boolean }>(
        'SELECT id, setor_id, ativo FROM membros WHERE id = $1 LIMIT 1',
        [parsed.data.membroId]
      );
      if (rows.length === 0 || !rows[0].ativo) return 'not_found' as const;
      if (!hasGlobalAccess(user) && rows[0].setor_id !== user.setorId) return 'forbidden' as const;

      await client.query(
        `UPDATE membros
         SET convite_token_hash = $2,
             convite_expira_em = $3,
             atualizado_em = NOW()
         WHERE id = $1`,
        [rows[0].id, inviteHash, expiraEm.toISOString()]
      );
      await writeAuditLog(client, {
        atorId: user.id,
        acao: 'auth.convite_gerado',
        entidade: 'membros',
        entidadeId: rows[0].id,
        diff: { expiraEm: expiraEm.toISOString() },
        ip,
        userAgent
      });
      return 'ok' as const;
    });

    if (status === 'not_found') {
      res.status(404).json({ error: 'Membro ativo não encontrado.' });
      return;
    }
    if (status === 'forbidden') {
      res.status(403).json({ error: 'Você só pode gerar convites para membros do seu setor.' });
      return;
    }

    res.status(201).json({
      membroId: parsed.data.membroId,
      convitePath: `/#/login?convite=${rawInvite}`,
      expiraEm: expiraEm.toISOString()
    });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

authRouter.get('/membros', requireAuth, async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const global = hasGlobalAccess(user);
    const membros = await withSystemTx(async (client) => {
      const { rows } = await client.query<{
        id: string;
        nome: string;
        email: string;
        iniciais: string;
        data_nascimento: string | Date | null;
        setor_id: string;
        setor_nome: string;
        subsetor: string;
        cargo: SessionUser['cargo'];
        ativo: boolean;
        permissoes: Record<string, boolean> | null;
        tem_senha: boolean;
      }>(
        `SELECT
           m.id, m.nome, m.email, m.iniciais, m.data_nascimento,
           m.setor_id, s.nome AS setor_nome, m.subsetor, m.cargo,
           m.ativo, m.permissoes, (m.senha_hash IS NOT NULL) AS tem_senha
         FROM membros m
         JOIN setores s ON s.id = m.setor_id
         WHERE ($1::boolean = TRUE OR m.setor_id = $2)
         ORDER BY m.nome ASC`,
        [global, user.setorId]
      );
      return rows.map((r) => ({
        id: r.id,
        nome: r.nome,
        email: r.email,
        iniciais: r.iniciais,
        dataNascimento:
          r.data_nascimento instanceof Date
            ? r.data_nascimento.toISOString().slice(0, 10)
            : r.data_nascimento ?? null,
        setorId: r.setor_id,
        setor: r.setor_nome,
        subsetor: r.subsetor || '',
        cargo: r.cargo,
        ativo: r.ativo,
        permissoes: r.permissoes ?? {},
        temSenha: Boolean(r.tem_senha)
      }));
    });
    res.json({ membros });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/auth/logout', requireAuth, async (req, res, next) => {
  try {
    const tokenHash = req.sessionTokenHash;
    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;
    if (tokenHash) {
      await withSystemTx(async (client) => {
        await client.query('UPDATE sessoes SET revogada_em = NOW() WHERE id = $1', [tokenHash]);
        await writeAuditLog(client, {
          atorId: req.user?.id ?? null,
          acao: 'auth.logout',
          entidade: 'sessoes',
          entidadeId: req.user?.id ?? null,
          ip,
          userAgent
        });
      });
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
