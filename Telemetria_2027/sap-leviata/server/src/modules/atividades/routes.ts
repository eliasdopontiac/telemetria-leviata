import crypto from 'node:crypto';
import { Router } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { withUserTx, writeAuditLog } from '../../db.js';
import {
  hasGlobalAccess,
  podeAlterarPrazoAtividade,
  podeCriarAtividade,
  podeExcluirAtividade,
  podeGerenciarAtividade,
  podeVerAtividade,
  type SessionUser
} from '../../lib/permissions.js';
import { getClientIp, requireAuth } from '../auth/session.js';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_SETORES = ['mecanica-naval', 'eletrica', 'gestao', 'marketing'] as const;
const VALID_STATUS = ['a_fazer', 'em_andamento', 'aguardando_material', 'concluida'] as const;
const VALID_PRIORIDADE = ['critica', 'alta', 'media', 'baixa'] as const;

function paramStr(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || '' : value || '';
}

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}

function toIsoDate(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function isSafeHttpUrl(raw: string): boolean {
  if (!raw.trim()) return true;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const createAtividadeSchema = z.object({
  titulo: z.string().trim().min(2).max(240),
  descricao: z.string().max(4000).optional().default(''),
  frente: z.string().max(100).optional().default(''),
  setorId: z.enum(VALID_SETORES).optional(),
  subsetor: z.string().max(100).optional().default(''),
  visibilidade: z.enum(['setor', 'subsetor']).optional().default('setor'),
  setoresCompartilhados: z.array(z.enum(VALID_SETORES)).optional().default([]),
  responsaveisIds: z.array(z.string().min(1)).optional().default([]),
  responsaveisTodos: z.boolean().optional().default(false),
  prioridade: z.enum(VALID_PRIORIDADE).optional().default('media'),
  caminhoCritico: z.boolean().optional().default(false),
  dependeDe: z.array(z.string().min(1)).optional().default([]),
  dependenciaNota: z.string().max(300).optional().default(''),
  inicio: z.string().regex(ISO_DATE).nullable().optional(),
  prazo: z.string().regex(ISO_DATE).nullable().optional()
});

const patchAtividadeSchema = z.object({
  versao: z.number().int().positive(),
  titulo: z.string().trim().min(2).max(240).optional(),
  descricao: z.string().max(4000).optional(),
  frente: z.string().max(100).optional(),
  subsetor: z.string().max(100).optional(),
  visibilidade: z.enum(['setor', 'subsetor']).optional(),
  setoresCompartilhados: z.array(z.enum(VALID_SETORES)).optional(),
  responsaveisIds: z.array(z.string().min(1)).optional(),
  responsaveisTodos: z.boolean().optional(),
  prioridade: z.enum(VALID_PRIORIDADE).optional(),
  caminhoCritico: z.boolean().optional(),
  dependeDe: z.array(z.string().min(1)).optional(),
  dependenciaNota: z.string().max(300).optional(),
  inicio: z.string().regex(ISO_DATE).nullable().optional(),
  prazo: z.string().regex(ISO_DATE).nullable().optional(),
  status: z.enum(VALID_STATUS).optional(),
  motivo: z.string().max(500).optional().default('')
});

const resultadoSchema = z.object({
  resultado: z.string().max(5000).default(''),
  linkResultado: z
    .string()
    .max(1000)
    .default('')
    .refine((v) => isSafeHttpUrl(v), { message: 'Use apenas links http:// ou https://.' })
});

const cicloSchema = z.object({
  acao: z.enum(['entrega', 'encerramento', 'reabertura']),
  motivo: z.string().max(500).optional().default('')
});

const checklistCreateSchema = z.object({
  texto: z.string().trim().min(1).max(400),
  responsavelId: z.string().min(1).nullable().optional(),
  prazo: z.string().regex(ISO_DATE).nullable().optional()
});

const checklistPatchSchema = z.object({
  texto: z.string().trim().min(1).max(400).optional(),
  concluida: z.boolean().optional(),
  ordem: z.number().int().min(0).optional(),
  responsavelId: z.string().min(1).nullable().optional(),
  prazo: z.string().regex(ISO_DATE).nullable().optional()
});

const comentarioCreateSchema = z.object({
  texto: z.string().trim().min(1).max(2000)
});

export interface HydratedAtividade {
  id: string;
  cicloId: string;
  codigo: string;
  titulo: string;
  descricao: string;
  frente: string;
  setorId: string;
  subsetor: string;
  visibilidade: 'setor' | 'subsetor';
  setoresCompartilhados: string[];
  status: (typeof VALID_STATUS)[number];
  prioridade: (typeof VALID_PRIORIDADE)[number];
  caminhoCritico: boolean;
  responsaveisTodos: boolean;
  responsaveisIds: string[];
  responsavelId: string | null;
  responsavel: string;
  inicio: string | null;
  prazo: string | null;
  dependeDe: string[];
  dependenciaNota: string;
  resultado: string;
  linkResultado: string;
  resultadoAtualizadoPor: string | null;
  resultadoAtualizadoEm: string | null;
  entregaRegistrada: Record<string, unknown> | null;
  encerradaEm: string | null;
  versao: number;
  checklist: Array<{
    id: string;
    texto: string;
    ordem: number;
    concluida: boolean;
    responsavelId: string | null;
    prazo: string | null;
    concluidaPorId: string | null;
    concluidaEm: string | null;
    atividadeVinculadaId: string | null;
  }>;
  comentarios: Array<{
    id: string;
    autorId: string | null;
    autor: string;
    texto: string;
    data: string;
  }>;
  historico: Array<{
    id: string;
    tipo: string;
    descricao: string;
    motivo: string;
    autorId: string | null;
    autor: string;
    data: string;
  }>;
}

export async function hydrateAtividades(
  client: PoolClient,
  rows: Record<string, unknown>[]
): Promise<HydratedAtividade[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => String(r.id));

  const [respRes, compRes, depRes, chkRes, comRes, histRes] = await Promise.all([
    client.query<{ atividade_id: string; membro_id: string; nome: string }>(
      `SELECT ar.atividade_id, ar.membro_id, m.nome
       FROM atividade_responsaveis ar
       JOIN membros m ON m.id = ar.membro_id
       WHERE ar.atividade_id = ANY($1::text[])
       ORDER BY m.nome`,
      [ids]
    ),
    client.query<{ atividade_id: string; setor_id: string }>(
      `SELECT atividade_id, setor_id FROM atividade_setores_compartilhados
       WHERE atividade_id = ANY($1::text[])`,
      [ids]
    ),
    client.query<{ atividade_id: string; depende_de_id: string }>(
      `SELECT atividade_id, depende_de_id FROM atividade_dependencias
       WHERE atividade_id = ANY($1::text[])`,
      [ids]
    ),
    client.query<Record<string, unknown>>(
      `SELECT id, atividade_id, texto, ordem, concluida, responsavel_id, prazo,
              concluida_por_id, concluida_em, atividade_vinculada_id
       FROM atividade_checklist
       WHERE atividade_id = ANY($1::text[])
       ORDER BY ordem ASC, criado_em ASC`,
      [ids]
    ),
    client.query<Record<string, unknown>>(
      `SELECT id, atividade_id, autor_id, autor_nome, texto, criado_em
       FROM atividade_comentarios
       WHERE atividade_id = ANY($1::text[])
       ORDER BY criado_em ASC`,
      [ids]
    ),
    client.query<Record<string, unknown>>(
      `SELECT id, atividade_id, tipo, descricao, motivo, autor_id, autor_nome, criado_em
       FROM atividade_historico
       WHERE atividade_id = ANY($1::text[])
       ORDER BY criado_em DESC`,
      [ids]
    )
  ]);

  const byId = <T extends { atividade_id?: string }>(list: T[]) => {
    const map = new Map<string, T[]>();
    for (const item of list) {
      const k = String(item.atividade_id);
      const arr = map.get(k) || [];
      arr.push(item);
      map.set(k, arr);
    }
    return map;
  };

  const respMap = byId(respRes.rows);
  const compMap = byId(compRes.rows);
  const depMap = byId(depRes.rows);
  const chkMap = byId(chkRes.rows as Array<{ atividade_id?: string } & Record<string, unknown>>);
  const comMap = byId(comRes.rows as Array<{ atividade_id?: string } & Record<string, unknown>>);
  const histMap = byId(histRes.rows as Array<{ atividade_id?: string } & Record<string, unknown>>);

  return rows.map((r) => {
    const id = String(r.id);
    const resps = respMap.get(id) || [];
    const responsaveisTodos = Boolean(r.responsaveis_todos);
    const responsaveisIds = resps.map((x) => x.membro_id);
    const responsavel = responsaveisTodos
      ? 'Todos'
      : resps.length > 0
        ? resps.map((x) => x.nome).join(', ')
        : 'A definir';

    return {
      id,
      cicloId: String(r.ciclo_id),
      codigo: String(r.codigo),
      titulo: String(r.titulo),
      descricao: String(r.descricao || ''),
      frente: String(r.frente || ''),
      setorId: String(r.setor_id),
      subsetor: String(r.subsetor || ''),
      visibilidade: r.visibilidade as 'setor' | 'subsetor',
      setoresCompartilhados: (compMap.get(id) || []).map((x) => x.setor_id),
      status: r.status as (typeof VALID_STATUS)[number],
      prioridade: r.prioridade as (typeof VALID_PRIORIDADE)[number],
      caminhoCritico: Boolean(r.caminho_critico),
      responsaveisTodos,
      responsaveisIds,
      responsavelId: responsaveisIds[0] || null,
      responsavel,
      inicio: toIsoDate(r.inicio as string | Date | null),
      prazo: toIsoDate(r.prazo as string | Date | null),
      dependeDe: (depMap.get(id) || []).map((x) => x.depende_de_id),
      dependenciaNota: String(r.dependencia_nota || ''),
      resultado: String(r.resultado || ''),
      linkResultado: String(r.link_resultado || ''),
      resultadoAtualizadoPor: r.resultado_atualizado_por ? String(r.resultado_atualizado_por) : null,
      resultadoAtualizadoEm: r.resultado_atualizado_em ? new Date(String(r.resultado_atualizado_em)).toISOString() : null,
      entregaRegistrada: (r.entrega_registrada as Record<string, unknown> | null) ?? null,
      encerradaEm: r.encerrada_em ? new Date(String(r.encerrada_em)).toISOString() : null,
      versao: Number(r.versao || 1),
      checklist: (chkMap.get(id) || []).map((c) => ({
        id: String(c.id),
        texto: String(c.texto),
        ordem: Number(c.ordem || 0),
        concluida: Boolean(c.concluida),
        responsavelId: c.responsavel_id ? String(c.responsavel_id) : null,
        prazo: toIsoDate(c.prazo as string | Date | null),
        concluidaPorId: c.concluida_por_id ? String(c.concluida_por_id) : null,
        concluidaEm: c.concluida_em ? new Date(String(c.concluida_em)).toISOString() : null,
        atividadeVinculadaId: c.atividade_vinculada_id ? String(c.atividade_vinculada_id) : null
      })),
      comentarios: (comMap.get(id) || []).map((cm) => ({
        id: String(cm.id),
        autorId: cm.autor_id ? String(cm.autor_id) : null,
        autor: String(cm.autor_nome),
        texto: String(cm.texto),
        data: new Date(String(cm.criado_em)).toISOString()
      })),
      historico: (histMap.get(id) || []).map((h) => ({
        id: String(h.id),
        tipo: String(h.tipo),
        descricao: String(h.descricao),
        motivo: String(h.motivo || ''),
        autorId: h.autor_id ? String(h.autor_id) : null,
        autor: String(h.autor_nome),
        data: new Date(String(h.criado_em)).toISOString()
      }))
    };
  });
}

async function temCicloDependencia(
  client: PoolClient,
  atividadeId: string,
  novasDeps: string[]
): Promise<boolean> {
  if (novasDeps.includes(atividadeId)) return true;
  if (novasDeps.length === 0) return false;
  const { rows } = await client.query<{ reached: boolean }>(
    `WITH RECURSIVE walk AS (
       SELECT unnest($1::text[]) AS node
       UNION
       SELECT d.depende_de_id
       FROM atividade_dependencias d
       JOIN walk w ON w.node = d.atividade_id
     )
     SELECT EXISTS (SELECT 1 FROM walk WHERE node = $2) AS reached`,
    [novasDeps, atividadeId]
  );
  return Boolean(rows[0]?.reached);
}

async function loadActivityRow(client: PoolClient, id: string) {
  const { rows } = await client.query<Record<string, unknown>>(
    `SELECT * FROM atividades WHERE id = $1 AND excluida_em IS NULL LIMIT 1`,
    [id]
  );
  if (rows.length === 0) return null;
  const hydrated = await hydrateAtividades(client, rows);
  return hydrated[0] ?? null;
}

function makeCodePrefix(setorId: string): string {
  const map: Record<string, string> = {
    'mecanica-naval': 'NV',
    eletrica: 'EL',
    gestao: 'GS',
    marketing: 'MK'
  };
  return map[setorId] || 'AT';
}

export const atividadesRouter = Router();

atividadesRouter.use('/atividades', requireAuth);

atividadesRouter.get('/atividades', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const setorFiltro = typeof req.query.setorId === 'string' ? req.query.setorId : null;
    const subsetorFiltro = typeof req.query.subsetor === 'string' ? req.query.subsetor : null;
    const statusFiltro = typeof req.query.status === 'string' ? req.query.status : null;
    const prioridadeFiltro = typeof req.query.prioridade === 'string' ? req.query.prioridade : null;
    const criticoFiltro = req.query.caminhoCritico === 'true';
    const busca = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const items = await withUserTx(user, async (client) => {
      const { rows } = await client.query<Record<string, unknown>>(
        `SELECT * FROM atividades
         WHERE excluida_em IS NULL
         ORDER BY COALESCE(prazo, DATE '9999-12-31') ASC, codigo ASC
         LIMIT 500`
      );
      const hydrated = await hydrateAtividades(client, rows);
      return hydrated.filter((at) => {
        if (!podeVerAtividade(user, at)) return false;
        if (setorFiltro && at.setorId !== setorFiltro && !at.setoresCompartilhados.includes(setorFiltro)) return false;
        if (subsetorFiltro && at.subsetor !== subsetorFiltro) return false;
        if (statusFiltro && at.status !== statusFiltro) return false;
        if (prioridadeFiltro && at.prioridade !== prioridadeFiltro) return false;
        if (criticoFiltro && !at.caminhoCritico) return false;
        if (busca) {
          const hay = `${at.codigo} ${at.titulo} ${at.responsavel} ${at.subsetor}`.toLowerCase();
          if (!hay.includes(busca)) return false;
        }
        return true;
      });
    });

    res.json({ atividades: items });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.get('/atividades/:id', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const atividade = await withUserTx(user, async (client) => {
      const at = await loadActivityRow(client, id);
      if (!at || !podeVerAtividade(user, at)) return null;
      return at;
    });

    if (!atividade) {
      res.status(404).json({ error: 'Atividade não encontrada.' });
      return;
    }
    res.json({ atividade });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.post('/atividades', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const parsed = createAtividadeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados inválidos.', details: parsed.error.flatten() });
      return;
    }
    const data = parsed.data;
    const setorId = hasGlobalAccess(user) ? data.setorId || 'eletrica' : user.setorId;

    if (!podeCriarAtividade(user, setorId)) {
      res.status(403).json({ error: 'Sem permissão para criar atividades neste setor.' });
      return;
    }

    const compartilhados = [...new Set(data.setoresCompartilhados.filter((s) => s !== setorId))];
    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const criada = await withUserTx(user, async (client) => {
      const newId = uid('at');
      const countRes = await client.query<{ n: string }>(
        'SELECT COUNT(*)::text AS n FROM atividades WHERE setor_id = $1',
        [setorId]
      );
      const nextNum = Number(countRes.rows[0]?.n || 0) + 1;
      const codigo = `${makeCodePrefix(setorId)}-${String(nextNum).padStart(2, '0')}`;

      await client.query(
        `INSERT INTO atividades (
          id, ciclo_id, codigo, titulo, descricao, frente, setor_id, subsetor,
          visibilidade, status, prioridade, caminho_critico, responsaveis_todos,
          inicio, prazo, dependencia_nota
        ) VALUES (
          $1, 'ciclo-2027', $2, $3, $4, $5, $6, $7,
          $8, 'a_fazer', $9, $10, $11,
          $12, $13, $14
        )`,
        [
          newId, codigo, data.titulo, data.descricao, data.frente, setorId, data.subsetor,
          data.visibilidade, data.prioridade, data.caminhoCritico, data.responsaveisTodos,
          data.inicio ?? null, data.prazo ?? null, data.dependenciaNota
        ]
      );

      for (const sid of compartilhados) {
        await client.query(
          `INSERT INTO atividade_setores_compartilhados (atividade_id, setor_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [newId, sid]
        );
      }

      if (!data.responsaveisTodos) {
        for (const rid of [...new Set(data.responsaveisIds)]) {
          await client.query(
            `INSERT INTO atividade_responsaveis (atividade_id, membro_id)
             VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [newId, rid]
          );
        }
      }

      const uniqueDeps = [...new Set(data.dependeDe)];
      if (await temCicloDependencia(client, newId, uniqueDeps)) {
        throw Object.assign(new Error('Dependência circular não permitida.'), { status: 400 });
      }
      for (const depId of uniqueDeps) {
        await client.query(
          `INSERT INTO atividade_dependencias (atividade_id, depende_de_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [newId, depId]
        );
      }

      await client.query(
        `INSERT INTO atividade_historico (id, atividade_id, tipo, descricao, autor_id, autor_nome)
         VALUES ($1, $2, 'criacao', $3, $4, $5)`,
        [uid('hist'), newId, `Atividade ${codigo} criada.`, user.id, user.nome]
      );

      await writeAuditLog(client, {
        atorId: user.id,
        acao: 'atividade.criada',
        entidade: 'atividades',
        entidadeId: newId,
        diff: { codigo, titulo: data.titulo, setorId, prazo: data.prazo ?? null },
        ip,
        userAgent
      });

      return loadActivityRow(client, newId);
    });

    res.status(201).json({ atividade: criada });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.patch('/atividades/:id', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const parsed = patchAtividadeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Dados inválidos.', details: parsed.error.flatten() });
      return;
    }
    const patch = parsed.data;
    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const atualizada = await withUserTx(user, async (client) => {
      const atual = await loadActivityRow(client, id);
      if (!atual || !podeVerAtividade(user, atual)) {
        throw Object.assign(new Error('Atividade não encontrada.'), { status: 404 });
      }

      const gerencia = podeGerenciarAtividade(user, atual);
      const alteraPrazo = podeAlterarPrazoAtividade(user, atual);
      if (!gerencia && !alteraPrazo) {
        throw Object.assign(new Error('Sem permissão para editar esta atividade.'), { status: 403 });
      }

      if (atual.versao !== patch.versao) {
        throw Object.assign(
          new Error('Conflito de edição: outro membro alterou esta atividade. Recarregue antes de salvar.'),
          { status: 409, currentVersion: atual.versao }
        );
      }

      const nextDeps = gerencia && patch.dependeDe ? [...new Set(patch.dependeDe)] : null;
      if (nextDeps && (await temCicloDependencia(client, id, nextDeps))) {
        throw Object.assign(new Error('Dependência circular ou para si mesma não é permitida.'), { status: 400 });
      }

      const nextTitulo = gerencia && patch.titulo !== undefined ? patch.titulo : atual.titulo;
      const nextDescricao = gerencia && patch.descricao !== undefined ? patch.descricao : atual.descricao;
      const nextFrente = gerencia && patch.frente !== undefined ? patch.frente : atual.frente;
      const nextSubsetor = gerencia && patch.subsetor !== undefined ? patch.subsetor : atual.subsetor;
      const nextVisibilidade = gerencia && patch.visibilidade !== undefined ? patch.visibilidade : atual.visibilidade;
      const nextPrioridade = gerencia && patch.prioridade !== undefined ? patch.prioridade : atual.prioridade;
      const nextCritico = gerencia && patch.caminhoCritico !== undefined ? patch.caminhoCritico : atual.caminhoCritico;
      const nextRespTodos = gerencia && patch.responsaveisTodos !== undefined ? patch.responsaveisTodos : atual.responsaveisTodos;
      const nextDepNota = gerencia && patch.dependenciaNota !== undefined ? patch.dependenciaNota : atual.dependenciaNota;
      const nextInicio = gerencia && patch.inicio !== undefined ? patch.inicio : atual.inicio;
      const nextPrazo = patch.prazo !== undefined ? patch.prazo : atual.prazo;
      const nextStatus = gerencia && patch.status !== undefined ? patch.status : atual.status;

      const upd = await client.query(
        `UPDATE atividades
         SET titulo = $2, descricao = $3, frente = $4, subsetor = $5,
             visibilidade = $6, prioridade = $7, caminho_critico = $8,
             responsaveis_todos = $9, dependencia_nota = $10,
             inicio = $11, prazo = $12, status = $13,
             versao = versao + 1, atualizado_em = NOW()
         WHERE id = $1 AND versao = $14 AND excluida_em IS NULL`,
        [
          id, nextTitulo, nextDescricao, nextFrente, nextSubsetor,
          nextVisibilidade, nextPrioridade, nextCritico,
          nextRespTodos, nextDepNota, nextInicio, nextPrazo, nextStatus,
          patch.versao
        ]
      );
      if (upd.rowCount === 0) {
        throw Object.assign(new Error('Conflito de edição detectado. Recarregue a atividade.'), { status: 409 });
      }

      if (gerencia && patch.setoresCompartilhados !== undefined) {
        await client.query('DELETE FROM atividade_setores_compartilhados WHERE atividade_id = $1', [id]);
        for (const sid of [...new Set(patch.setoresCompartilhados.filter((s) => s !== atual.setorId))]) {
          await client.query(
            'INSERT INTO atividade_setores_compartilhados (atividade_id, setor_id) VALUES ($1, $2)',
            [id, sid]
          );
        }
      }

      if (gerencia && (patch.responsaveisIds !== undefined || patch.responsaveisTodos !== undefined)) {
        await client.query('DELETE FROM atividade_responsaveis WHERE atividade_id = $1', [id]);
        if (!nextRespTodos) {
          const ids = patch.responsaveisIds ?? atual.responsaveisIds;
          for (const rid of [...new Set(ids)]) {
            await client.query(
              'INSERT INTO atividade_responsaveis (atividade_id, membro_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
              [id, rid]
            );
          }
        }
      }

      if (nextDeps) {
        await client.query('DELETE FROM atividade_dependencias WHERE atividade_id = $1', [id]);
        for (const depId of nextDeps) {
          await client.query(
            'INSERT INTO atividade_dependencias (atividade_id, depende_de_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [id, depId]
          );
        }
      }

      const prazoMudou = nextPrazo !== atual.prazo;
      const tipoHist = prazoMudou ? 'prazo' : nextStatus !== atual.status ? 'status' : 'edicao';
      const descHist = prazoMudou
        ? `Prazo alterado de ${atual.prazo || 'sem prazo'} para ${nextPrazo || 'sem prazo'}.`
        : nextStatus !== atual.status
          ? `Status alterado de ${atual.status} para ${nextStatus}.`
          : 'Atividade atualizada.';

      await client.query(
        `INSERT INTO atividade_historico (id, atividade_id, tipo, descricao, motivo, autor_id, autor_nome)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [uid('hist'), id, tipoHist, descHist, patch.motivo, user.id, user.nome]
      );

      await writeAuditLog(client, {
        atorId: user.id,
        acao: 'atividade.editada',
        entidade: 'atividades',
        entidadeId: id,
        diff: { prazoAnterior: atual.prazo, prazoNovo: nextPrazo, status: nextStatus, motivo: patch.motivo },
        ip,
        userAgent
      });

      return loadActivityRow(client, id);
    });

    res.json({ atividade: atualizada });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.delete('/atividades/:id', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    await withUserTx(user, async (client) => {
      const atual = await loadActivityRow(client, id);
      if (!atual || !podeVerAtividade(user, atual)) {
        throw Object.assign(new Error('Atividade não encontrada.'), { status: 404 });
      }
      if (!podeExcluirAtividade(user, atual)) {
        throw Object.assign(new Error('Sem permissão para excluir esta atividade.'), { status: 403 });
      }

      await client.query(
        `UPDATE atividades SET excluida_em = NOW(), versao = versao + 1, atualizado_em = NOW()
         WHERE id = $1`,
        [id]
      );
      await client.query(
        `DELETE FROM atividade_dependencias WHERE depende_de_id = $1 OR atividade_id = $1`,
        [id]
      );
      await client.query(
        `INSERT INTO atividade_historico (id, atividade_id, tipo, descricao, autor_id, autor_nome)
         VALUES ($1, $2, 'exclusao', 'Atividade removida (exclusão lógica).', $3, $4)`,
        [uid('hist'), id, user.id, user.nome]
      );
      await writeAuditLog(client, {
        atorId: user.id,
        acao: 'atividade.excluida',
        entidade: 'atividades',
        entidadeId: id,
        diff: { codigo: atual.codigo, titulo: atual.titulo },
        ip,
        userAgent
      });
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.patch('/atividades/:id/resultado', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const parsed = resultadoSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Resultado inválido.' });
      return;
    }

    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const atualizada = await withUserTx(user, async (client) => {
      const atual = await loadActivityRow(client, id);
      if (!atual || !podeVerAtividade(user, atual)) {
        throw Object.assign(new Error('Atividade não encontrada.'), { status: 404 });
      }
      await client.query(
        `UPDATE atividades
         SET resultado = $2, link_resultado = $3,
             resultado_atualizado_por = $4, resultado_atualizado_em = NOW(),
             versao = versao + 1, atualizado_em = NOW()
         WHERE id = $1`,
        [id, parsed.data.resultado.trim(), parsed.data.linkResultado.trim(), user.nome]
      );
      await client.query(
        `INSERT INTO atividade_historico (id, atividade_id, tipo, descricao, autor_id, autor_nome)
         VALUES ($1, $2, 'resultado', 'Resultados e conclusões atualizados.', $3, $4)`,
        [uid('hist'), id, user.id, user.nome]
      );
      await writeAuditLog(client, {
        atorId: user.id,
        acao: 'atividade.resultado',
        entidade: 'atividades',
        entidadeId: id,
        ip,
        userAgent
      });
      return loadActivityRow(client, id);
    });

    res.json({ atividade: atualizada });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.post('/atividades/:id/ciclo', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const parsed = cicloSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Ação de ciclo inválida.' });
      return;
    }
    const { acao, motivo } = parsed.data;
    if (acao === 'reabertura' && !motivo.trim()) {
      res.status(400).json({ error: 'Informe o motivo para reabrir a atividade.' });
      return;
    }

    const ip = getClientIp(req);
    const userAgent = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : null;

    const atualizada = await withUserTx(user, async (client) => {
      const atual = await loadActivityRow(client, id);
      if (!atual || !podeVerAtividade(user, atual)) {
        throw Object.assign(new Error('Atividade não encontrada.'), { status: 404 });
      }
      if (!podeGerenciarAtividade(user, atual)) {
        throw Object.assign(new Error('Sem permissão para executar esta ação.'), { status: 403 });
      }

      if (acao === 'entrega') {
        const entrega = { data: new Date().toISOString().slice(0, 10), por: user.nome, motivo: motivo.trim() };
        await client.query(
          `UPDATE atividades SET entrega_registrada = $2::jsonb, versao = versao + 1, atualizado_em = NOW() WHERE id = $1`,
          [id, JSON.stringify(entrega)]
        );
      } else if (acao === 'encerramento') {
        await client.query(
          `UPDATE atividades SET status = 'concluida', encerrada_em = NOW(), versao = versao + 1, atualizado_em = NOW() WHERE id = $1`,
          [id]
        );
      } else {
        await client.query(
          `UPDATE atividades SET status = 'em_andamento', encerrada_em = NULL, versao = versao + 1, atualizado_em = NOW() WHERE id = $1`,
          [id]
        );
      }

      const label = acao === 'entrega' ? 'Entrega registrada.' : acao === 'encerramento' ? 'Atividade encerrada.' : 'Atividade reaberta.';
      await client.query(
        `INSERT INTO atividade_historico (id, atividade_id, tipo, descricao, motivo, autor_id, autor_nome)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [uid('hist'), id, acao, label, motivo.trim(), user.id, user.nome]
      );
      await writeAuditLog(client, {
        atorId: user.id,
        acao: `atividade.${acao}`,
        entidade: 'atividades',
        entidadeId: id,
        diff: { motivo: motivo.trim() },
        ip,
        userAgent
      });
      return loadActivityRow(client, id);
    });

    res.json({ atividade: atualizada });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.post('/atividades/:id/checklist', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const parsed = checklistCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Etapa inválida.' });
      return;
    }

    const atualizada = await withUserTx(user, async (client) => {
      const atual = await loadActivityRow(client, id);
      if (!atual || !podeVerAtividade(user, atual)) {
        throw Object.assign(new Error('Atividade não encontrada.'), { status: 404 });
      }
      const nextOrdem = atual.checklist.length;
      await client.query(
        `INSERT INTO atividade_checklist (id, atividade_id, texto, ordem, responsavel_id, prazo)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [uid('chk'), id, parsed.data.texto, nextOrdem, parsed.data.responsavelId ?? null, parsed.data.prazo ?? null]
      );
      return loadActivityRow(client, id);
    });

    res.status(201).json({ atividade: atualizada });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.patch('/atividades/:id/checklist/:itemId', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const itemId = paramStr(req.params.itemId);
    const parsed = checklistPatchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Atualização de etapa inválida.' });
      return;
    }

    const atualizada = await withUserTx(user, async (client) => {
      const atual = await loadActivityRow(client, id);
      if (!atual || !podeVerAtividade(user, atual)) {
        throw Object.assign(new Error('Atividade não encontrada.'), { status: 404 });
      }
      const item = atual.checklist.find((c) => c.id === itemId);
      if (!item) {
        throw Object.assign(new Error('Etapa não encontrada.'), { status: 404 });
      }
      const nextConcluida = parsed.data.concluida ?? item.concluida;
      await client.query(
        `UPDATE atividade_checklist
         SET texto = $3, concluida = $4, ordem = $5, responsavel_id = $6, prazo = $7,
             concluida_por_id = CASE WHEN $4 = TRUE AND concluida = FALSE THEN $8 WHEN $4 = FALSE THEN NULL ELSE concluida_por_id END,
             concluida_em = CASE WHEN $4 = TRUE AND concluida = FALSE THEN NOW() WHEN $4 = FALSE THEN NULL ELSE concluida_em END
         WHERE id = $1 AND atividade_id = $2`,
        [
          itemId, id,
          parsed.data.texto ?? item.texto,
          nextConcluida,
          parsed.data.ordem ?? item.ordem,
          parsed.data.responsavelId !== undefined ? parsed.data.responsavelId : item.responsavelId,
          parsed.data.prazo !== undefined ? parsed.data.prazo : item.prazo,
          user.id
        ]
      );
      return loadActivityRow(client, id);
    });

    res.json({ atividade: atualizada });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.delete('/atividades/:id/checklist/:itemId', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const itemId = paramStr(req.params.itemId);

    const atualizada = await withUserTx(user, async (client) => {
      const atual = await loadActivityRow(client, id);
      if (!atual || !podeVerAtividade(user, atual)) {
        throw Object.assign(new Error('Atividade não encontrada.'), { status: 404 });
      }
      await client.query(
        'DELETE FROM atividade_checklist WHERE id = $1 AND atividade_id = $2',
        [itemId, id]
      );
      return loadActivityRow(client, id);
    });

    res.json({ atividade: atualizada });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.post('/atividades/:id/comentarios', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const parsed = comentarioCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Comentário inválido.' });
      return;
    }

    const atualizada = await withUserTx(user, async (client) => {
      const atual = await loadActivityRow(client, id);
      if (!atual || !podeVerAtividade(user, atual)) {
        throw Object.assign(new Error('Atividade não encontrada.'), { status: 404 });
      }
      await client.query(
        `INSERT INTO atividade_comentarios (id, atividade_id, autor_id, autor_nome, texto)
         VALUES ($1, $2, $3, $4, $5)`,
        [uid('cm'), id, user.id, user.nome, parsed.data.texto]
      );
      return loadActivityRow(client, id);
    });

    res.status(201).json({ atividade: atualizada });
  } catch (err) {
    next(err);
  }
});

atividadesRouter.delete('/atividades/:id/comentarios/:comentarioId', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const id = paramStr(req.params.id);
    const comentarioId = paramStr(req.params.comentarioId);

    const atualizada = await withUserTx(user, async (client) => {
      const atual = await loadActivityRow(client, id);
      if (!atual || !podeVerAtividade(user, atual)) {
        throw Object.assign(new Error('Atividade não encontrada.'), { status: 404 });
      }
      const cm = atual.comentarios.find((c) => c.id === comentarioId);
      if (!cm) {
        throw Object.assign(new Error('Comentário não encontrado.'), { status: 404 });
      }
      if (cm.autorId !== user.id && !podeGerenciarAtividade(user, atual) && !hasGlobalAccess(user)) {
        throw Object.assign(new Error('Sem permissão para excluir este comentário.'), { status: 403 });
      }
      await client.query(
        'DELETE FROM atividade_comentarios WHERE id = $1 AND atividade_id = $2',
        [comentarioId, id]
      );
      return loadActivityRow(client, id);
    });

    res.json({ atividade: atualizada });
  } catch (err) {
    next(err);
  }
});
