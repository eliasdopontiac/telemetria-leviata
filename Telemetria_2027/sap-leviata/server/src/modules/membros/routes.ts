import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { isDatabaseConfigured, withSystemTx, writeAuditLog } from '../../db.js';
import {
  hasGlobalAccess,
  isDesenvolvedor,
  isGestaoSetor,
  type Cargo,
  type SessionUser
} from '../../lib/permissions.js';
import { generateRandomToken, getClientIp, hashToken, requireAuth } from '../auth/session.js';

const INVITE_HOURS = 72;
const SETORES_VALIDOS = ['mecanica-naval', 'eletrica', 'gestao', 'marketing', 'equipe'] as const;
const CARGOS_EDITAVEIS = ['Membro', 'Gerente', 'Líder', 'Capitão'] as const;

const SETOR_PREFIX: Record<string, string> = {
  'mecanica-naval': 'nav',
  eletrica: 'el',
  gestao: 'ges',
  marketing: 'mkt',
  equipe: 'eq'
};

const optionalEmailSchema = z
  .union([z.string().trim().email('Informe um e-mail válido.').max(254), z.literal(''), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    return val.toLowerCase();
  });

const optionalDateSchema = z
  .union([
    z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato de data AAAA-MM-DD.'),
    z.literal(''),
    z.null()
  ])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    return val;
  });

const createMemberSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome completo (mínimo 2 caracteres).').max(120),
  email: optionalEmailSchema,
  dataNascimento: optionalDateSchema,
  setorId: z.enum(SETORES_VALIDOS),
  subsetor: z.string().trim().max(80).optional().default(''),
  cargo: z.enum(CARGOS_EDITAVEIS),
  gerarConvite: z.boolean().optional().default(false)
});

const updateMemberSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome completo (mínimo 2 caracteres).').max(120).optional(),
  email: optionalEmailSchema,
  dataNascimento: optionalDateSchema,
  setorId: z.enum(SETORES_VALIDOS).optional(),
  subsetor: z.string().trim().max(80).optional(),
  cargo: z.enum(CARGOS_EDITAVEIS).optional(),
  ativo: z.boolean().optional()
});

interface MemberDbRow {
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
  tem_senha: boolean;
}

function mapMember(r: MemberDbRow) {
  return {
    id: r.id,
    nome: r.nome,
    email: r.email ?? null,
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
  };
}

function buildIniciais(nome: string): string {
  return (
    nome
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'LV'
  );
}

function buildMemberId(setorId: string, nome: string): string {
  const prefix = SETOR_PREFIX[setorId] || 'usr';
  const slug = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20) || 'membro';
  const suffix = crypto.randomBytes(2).toString('hex');
  return `usr-${prefix}-${slug}-${suffix}`;
}

function isPgUniqueViolation(err: unknown): boolean {
  return Boolean(err && typeof err === 'object' && (err as { code?: string }).code === '23505');
}

export const membrosRouter = Router();

membrosRouter.use('/membros', requireAuth);

membrosRouter.get('/membros', async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Banco de dados ainda não configurado.' });
      return;
    }

    const user = req.user as SessionUser;
    const global = hasGlobalAccess(user);
    const membros = await withSystemTx(async (client) => {
      const { rows } = await client.query<MemberDbRow>(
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
      return rows.map(mapMember);
    });
    res.json({ membros });
  } catch (err) {
    next(err);
  }
});

membrosRouter.post('/membros', async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Banco de dados ainda não configurado.' });
      return;
    }

    const user = req.user as SessionUser;
    if (!hasGlobalAccess(user) && !isGestaoSetor(user)) {
      res.status(403).json({ error: 'Sem permissão para cadastrar membros.' });
      return;
    }

    const parsed = createMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const data = parsed.data;
    let setorId: string = data.setorId;
    let subsetor = data.subsetor || '';
    const cargo = data.cargo;
    const email = data.email ?? null;
    const dataNascimento = data.dataNascimento ?? null;

    if (cargo === 'Capitão' || setorId === 'equipe') {
      if (!isDesenvolvedor(user)) {
        res.status(403).json({ error: 'Apenas o Desenvolvedor pode cadastrar o Capitão da equipe.' });
        return;
      }
      if (setorId === 'equipe' && cargo !== 'Capitão') {
        res.status(400).json({ error: 'O setor Equipe Leviatã é exclusivo para Capitão.' });
        return;
      }
      setorId = 'equipe';
      subsetor = subsetor || 'Coordenação Geral';
    } else if (!hasGlobalAccess(user) && setorId !== user.setorId) {
      res.status(403).json({ error: 'Você só pode cadastrar membros no seu próprio setor.' });
      return;
    }

    if (data.gerarConvite && !email) {
      res.status(400).json({ error: 'Informe um e-mail real para já gerar o link de convite.' });
      return;
    }

    const id = buildMemberId(setorId, data.nome);
    const iniciais = buildIniciais(data.nome);
    const rawInvite = data.gerarConvite ? generateRandomToken(32) : null;
    const inviteHash = rawInvite ? hashToken(rawInvite) : null;
    const expiraEm = rawInvite ? new Date(Date.now() + INVITE_HOURS * 60 * 60 * 1000) : null;
    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const membro = await withSystemTx(async (client) => {
      await client.query(
        `INSERT INTO membros (
           id, nome, email, iniciais, data_nascimento,
           setor_id, subsetor, cargo, ativo,
           convite_token_hash, convite_expira_em
         ) VALUES (
           $1, $2, $3, $4, $5,
           $6, $7, $8, TRUE,
           $9, $10
         )`,
        [
          id,
          data.nome,
          email,
          iniciais,
          dataNascimento,
          setorId,
          subsetor,
          cargo,
          inviteHash,
          expiraEm ? expiraEm.toISOString() : null
        ]
      );

      const { rows } = await client.query<MemberDbRow>(
        `SELECT
           m.id, m.nome, m.email, m.iniciais, m.data_nascimento,
           m.setor_id, s.nome AS setor_nome, m.subsetor, m.cargo,
           m.ativo, m.permissoes, (m.senha_hash IS NOT NULL) AS tem_senha
         FROM membros m
         JOIN setores s ON s.id = m.setor_id
         WHERE m.id = $1
         LIMIT 1`,
        [id]
      );

      await writeAuditLog(client, {
        atorId: user.id,
        acao: 'membro.criado',
        entidade: 'membros',
        entidadeId: id,
        diff: { nome: data.nome, email, setorId, subsetor, cargo, gerarConvite: data.gerarConvite },
        ip,
        userAgent
      });

      if (expiraEm) {
        await writeAuditLog(client, {
          atorId: user.id,
          acao: 'auth.convite_gerado',
          entidade: 'membros',
          entidadeId: id,
          diff: { expiraEm: expiraEm.toISOString() },
          ip,
          userAgent
        });
      }

      return mapMember(rows[0]);
    });

    res.status(201).json({
      membro,
      ...(rawInvite && expiraEm
        ? {
            convitePath: `/#/login?convite=${rawInvite}`,
            expiraEm: expiraEm.toISOString()
          }
        : {})
    });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      res.status(409).json({ error: 'Já existe um membro cadastrado com este e-mail.' });
      return;
    }
    next(err);
  }
});

membrosRouter.patch('/membros/:id', async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Banco de dados ainda não configurado.' });
      return;
    }

    const user = req.user as SessionUser;
    if (!hasGlobalAccess(user) && !isGestaoSetor(user)) {
      res.status(403).json({ error: 'Sem permissão para editar membros.' });
      return;
    }

    const targetId = String(req.params.id || '').trim();
    if (!targetId) {
      res.status(400).json({ error: 'Membro inválido.' });
      return;
    }

    const parsed = updateMemberSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
      return;
    }

    const patch = parsed.data;
    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const result = await withSystemTx(async (client) => {
      const { rows: existingRows } = await client.query<{
        id: string;
        nome: string;
        email: string | null;
        iniciais: string;
        data_nascimento: string | Date | null;
        setor_id: string;
        subsetor: string;
        cargo: Cargo;
        ativo: boolean;
        tem_senha: boolean;
      }>(
        `SELECT
           id, nome, email, iniciais, data_nascimento,
           setor_id, subsetor, cargo, ativo,
           (senha_hash IS NOT NULL) AS tem_senha
         FROM membros
         WHERE id = $1
         LIMIT 1`,
        [targetId]
      );

      if (existingRows.length === 0) {
        return { kind: 'not_found' as const };
      }

      const alvo = existingRows[0];

      if (alvo.cargo === 'Desenvolvedor') {
        if (alvo.id !== user.id) {
          return { kind: 'forbidden' as const, message: 'Apenas o próprio Desenvolvedor pode editar esta conta.' };
        }
        if (
          patch.ativo === false ||
          (patch.cargo !== undefined && (patch.cargo as string) !== 'Desenvolvedor') ||
          (patch.setorId !== undefined && patch.setorId !== alvo.setor_id)
        ) {
          return {
            kind: 'forbidden' as const,
            message: 'Não é permitido alterar setor, cargo ou desativar a conta de Desenvolvedor.'
          };
        }
      } else {
        if (alvo.cargo === 'Capitão' || patch.cargo === 'Capitão' || patch.setorId === 'equipe') {
          if (!isDesenvolvedor(user)) {
            return { kind: 'forbidden' as const, message: 'Apenas o Desenvolvedor pode gerenciar contas de Capitão.' };
          }
        }
        if (!hasGlobalAccess(user)) {
          if (alvo.setor_id !== user.setorId) {
            return { kind: 'forbidden' as const, message: 'Você só pode editar membros do seu setor.' };
          }
          if (patch.setorId !== undefined && patch.setorId !== user.setorId) {
            return { kind: 'forbidden' as const, message: 'Você não pode transferir membros para outro setor.' };
          }
        }
      }

      if (alvo.id === user.id && patch.ativo === false) {
        return { kind: 'bad_request' as const, message: 'Você não pode desativar a própria conta.' };
      }

      const nextEmail = patch.email !== undefined ? patch.email : alvo.email;
      if (nextEmail === null && alvo.tem_senha) {
        return {
          kind: 'bad_request' as const,
          message: 'Não é possível remover o e-mail de uma conta que já possui senha ativa.'
        };
      }

      const nextNome = patch.nome ?? alvo.nome;
      const nextIniciais = patch.nome ? buildIniciais(nextNome) : alvo.iniciais;
      const nextDob =
        patch.dataNascimento !== undefined
          ? patch.dataNascimento
          : alvo.data_nascimento instanceof Date
            ? alvo.data_nascimento.toISOString().slice(0, 10)
            : alvo.data_nascimento ?? null;
      const nextCargo: Cargo =
        alvo.cargo === 'Desenvolvedor' ? 'Desenvolvedor' : (patch.cargo ?? alvo.cargo);
      let nextSetorId =
        alvo.cargo === 'Desenvolvedor' ? alvo.setor_id : (patch.setorId ?? alvo.setor_id);
      let nextSubsetor =
        alvo.cargo === 'Desenvolvedor' ? alvo.subsetor : (patch.subsetor ?? alvo.subsetor);

      if (nextCargo === 'Capitão') {
        nextSetorId = 'equipe';
        nextSubsetor = nextSubsetor || 'Coordenação Geral';
      } else if (nextCargo !== 'Desenvolvedor' && nextSetorId === 'equipe') {
        return { kind: 'bad_request' as const, message: 'O setor Equipe Leviatã é exclusivo para Capitão.' };
      }

      const nextAtivo = patch.ativo !== undefined ? patch.ativo : alvo.ativo;

      await client.query(
        `UPDATE membros
         SET nome = $2,
             email = $3,
             iniciais = $4,
             data_nascimento = $5,
             setor_id = $6,
             subsetor = $7,
             cargo = $8,
             ativo = $9,
             atualizado_em = NOW()
         WHERE id = $1`,
        [
          targetId,
          nextNome,
          nextEmail,
          nextIniciais,
          nextDob,
          nextSetorId,
          nextSubsetor,
          nextCargo,
          nextAtivo
        ]
      );

      if (patch.ativo === false && alvo.ativo) {
        await client.query(
          `UPDATE sessoes
           SET revogada_em = NOW()
           WHERE membro_id = $1 AND revogada_em IS NULL`,
          [targetId]
        );
      }

      const acao =
        patch.ativo === false && alvo.ativo
          ? 'membro.desativado'
          : patch.ativo === true && !alvo.ativo
            ? 'membro.reativado'
            : 'membro.atualizado';

      await writeAuditLog(client, {
        atorId: user.id,
        acao,
        entidade: 'membros',
        entidadeId: targetId,
        diff: {
          nome: nextNome,
          email: nextEmail,
          setorId: nextSetorId,
          subsetor: nextSubsetor,
          cargo: nextCargo,
          ativo: nextAtivo
        },
        ip,
        userAgent
      });

      const { rows: updatedRows } = await client.query<MemberDbRow>(
        `SELECT
           m.id, m.nome, m.email, m.iniciais, m.data_nascimento,
           m.setor_id, s.nome AS setor_nome, m.subsetor, m.cargo,
           m.ativo, m.permissoes, (m.senha_hash IS NOT NULL) AS tem_senha
         FROM membros m
         JOIN setores s ON s.id = m.setor_id
         WHERE m.id = $1
         LIMIT 1`,
        [targetId]
      );

      return { kind: 'ok' as const, membro: mapMember(updatedRows[0]) };
    });

    if (result.kind === 'not_found') {
      res.status(404).json({ error: 'Membro não encontrado.' });
      return;
    }
    if (result.kind === 'forbidden') {
      res.status(403).json({ error: result.message });
      return;
    }
    if (result.kind === 'bad_request') {
      res.status(400).json({ error: result.message });
      return;
    }

    res.json({ membro: result.membro });
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      res.status(409).json({ error: 'Já existe um membro cadastrado com este e-mail.' });
      return;
    }
    next(err);
  }
});

membrosRouter.delete('/membros/:id', async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Banco de dados ainda não configurado.' });
      return;
    }

    const user = req.user as SessionUser;
    if (!hasGlobalAccess(user) && !isGestaoSetor(user)) {
      res.status(403).json({ error: 'Sem permissão para excluir membros.' });
      return;
    }

    const targetId = String(req.params.id || '').trim();
    if (!targetId) {
      res.status(400).json({ error: 'Membro inválido.' });
      return;
    }
    if (targetId === user.id) {
      res.status(400).json({ error: 'Você não pode excluir a própria conta.' });
      return;
    }

    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const result = await withSystemTx(async (client) => {
      const { rows } = await client.query<{
        id: string;
        nome: string;
        setor_id: string;
        cargo: Cargo;
      }>('SELECT id, nome, setor_id, cargo FROM membros WHERE id = $1 LIMIT 1', [targetId]);

      if (rows.length === 0) return { kind: 'not_found' as const };
      const alvo = rows[0];

      if (alvo.cargo === 'Desenvolvedor') {
        return { kind: 'forbidden' as const, message: 'Não é permitido excluir a conta de Desenvolvedor.' };
      }
      if (alvo.cargo === 'Capitão' && !isDesenvolvedor(user)) {
        return { kind: 'forbidden' as const, message: 'Apenas o Desenvolvedor pode excluir a conta de Capitão.' };
      }
      if (!hasGlobalAccess(user) && alvo.setor_id !== user.setorId) {
        return { kind: 'forbidden' as const, message: 'Você só pode excluir membros do seu setor.' };
      }

      await client.query('DELETE FROM membros WHERE id = $1', [targetId]);
      await writeAuditLog(client, {
        atorId: user.id,
        acao: 'membro.excluido',
        entidade: 'membros',
        entidadeId: targetId,
        diff: { nome: alvo.nome, setorId: alvo.setor_id, cargo: alvo.cargo },
        ip,
        userAgent
      });
      return { kind: 'ok' as const };
    });

    if (result.kind === 'not_found') {
      res.status(404).json({ error: 'Membro não encontrado.' });
      return;
    }
    if (result.kind === 'forbidden') {
      res.status(403).json({ error: result.message });
      return;
    }

    res.json({ ok: true, id: targetId });
  } catch (err) {
    next(err);
  }
});
