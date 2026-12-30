import { Router } from 'express';
import type { PoolClient } from 'pg';
import { z } from 'zod';
import { withUserTx, writeAuditLog } from '../../db.js';
import { hasGlobalAccess, isGestaoSetor, podeVerAtividade, type SessionUser } from '../../lib/permissions.js';
import { hydrateAtividades } from '../atividades/routes.js';
import { requireAuth } from '../auth/session.js';

const posicao = z.object({
  x: z.number().min(4).max(96),
  y: z.number().min(7).max(93)
});
const novoPino = posicao.extend({
  id: z.uuid(),
  nome: z.string().trim().min(1).max(80),
  atividadeId: z.string().min(1).max(150).optional()
});
const moverPino = posicao.extend({ versao: z.number().int().positive() });

interface PinRow {
  id: string;
  nome: string;
  x: number;
  y: number;
  atividade_ids: string[];
  setor_id: string | null;
  autor_id: string | null;
  versao: number;
}

function podeEditarMapa(user: SessionUser) {
  return hasGlobalAccess(user) || isGestaoSetor(user);
}

function podeMover(user: SessionUser, pino: PinRow) {
  return hasGlobalAccess(user) ||
    (isGestaoSetor(user) && (!pino.setor_id || pino.setor_id === user.setorId));
}

async function serializarPinos(client: PoolClient, user: SessionUser, rows: PinRow[]) {
  const ids = [...new Set(rows.flatMap((pino) => pino.atividade_ids))];
  const { rows: atividades } = await client.query<Record<string, unknown>>(
    'SELECT * FROM atividades WHERE excluida_em IS NULL AND id = ANY($1::text[])', [ids]
  );
  const visiveis = new Set((await hydrateAtividades(client, atividades))
    .filter((atividade) => podeVerAtividade(user, atividade))
    .map((atividade) => atividade.id));
  return rows.map((pino) => ({
    id: pino.id, nome: pino.nome, x: pino.x, y: pino.y, versao: pino.versao,
    atividadeIds: pino.atividade_ids.filter((id) => visiveis.has(id)),
    podeMover: podeMover(user, pino)
  }));
}

export const montagemRouter = Router();
montagemRouter.use('/montagem', requireAuth);

montagemRouter.get('/montagem/pinos', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const pinos = await withUserTx(user, async (client) => {
      const { rows } = await client.query<PinRow>('SELECT * FROM montagem_pinos ORDER BY nome, id');
      return serializarPinos(client, user, rows);
    });
    res.json({ pinos, podeEditar: podeEditarMapa(user) });
  } catch (err) {
    next(err);
  }
});

montagemRouter.post('/montagem/pinos', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    if (!podeEditarMapa(user)) {
      res.status(403).json({ error: 'Seu perfil não pode adicionar pinos.' });
      return;
    }
    const parsed = novoPino.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Preencha o nome e selecione uma posição no mapa.' });
      return;
    }
    const { id, nome, x, y, atividadeId } = parsed.data;
    const pino = await withUserTx(user, async (client) => {
      const setor = user.setorId === 'equipe' ? null : user.setorId;
      const pin = { id, nome, x, y, setor_id: setor, autor_id: user.id, atividade_ids: atividadeId ? [atividadeId] : [], versao: 1 };
      const [retorno] = await serializarPinos(client, user, [pin]);
      if (atividadeId && !retorno.atividadeIds.includes(atividadeId)) return null;
      const { rowCount } = await client.query(
        'INSERT INTO montagem_pinos (id,nome,x,y,setor_id,atividade_ids,autor_id) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING',
        [id, nome, x, y, setor, pin.atividade_ids, user.id]
      );
      if (!rowCount) {
        const { rows } = await client.query<PinRow>('SELECT * FROM montagem_pinos WHERE id = $1 AND autor_id = $2', [id, user.id]);
        if (!rows.length) return null;
        const [existente] = await serializarPinos(client, user, rows);
        return existente;
      }
      await writeAuditLog(client, { atorId: user.id, acao: 'montagem.criar_pino', entidade: 'montagem_pinos', entidadeId: id, diff: { nome, x, y, atividadeId } });
      return retorno;
    });
    if (!pino) {
      res.status(400).json({ error: 'A atividade selecionada não está disponível.' });
      return;
    }
    res.status(201).json({ pino });
  } catch (err) {
    next(err);
  }
});

montagemRouter.patch('/montagem/pinos/:id', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const parsed = moverPino.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Informe uma posição válida e a versão do pino.' });
      return;
    }
    const { x, y, versao } = parsed.data;
    const result = await withUserTx(user, async (client) => {
      const { rows: [atual] } = await client.query<PinRow>(
        'SELECT * FROM montagem_pinos WHERE id = $1', [req.params.id]
      );
      if (!atual) return { status: 404, error: 'Pino não encontrado.' };
      if (!podeMover(user, atual)) return { status: 403, error: 'Seu perfil não pode mover este pino.' };
      const { rows: [salvo] } = await client.query<PinRow>(
        'UPDATE montagem_pinos SET x = $1, y = $2, versao = versao + 1 WHERE id = $3 AND versao = $4 RETURNING *',
        [x, y, atual.id, versao]
      );
      if (!salvo) return { status: 409, error: 'O pino foi alterado. Confira a posição atual antes de reenviar.' };
      await writeAuditLog(client, {
        atorId: user.id, acao: 'montagem.mover_pino', entidade: 'montagem_pinos', entidadeId: salvo.id,
        diff: { anterior: { x: atual.x, y: atual.y }, nova: { x, y } }
      });
      const [pino] = await serializarPinos(client, user, [salvo]);
      return { status: 200, pino };
    });
    const { status, ...body } = result;
    res.status(status).json(body);
  } catch (err) {
    next(err);
  }
});
