import { Router } from 'express';
import { withUserTx } from '../../db.js';
import { podeVerAtividade, type SessionUser } from '../../lib/permissions.js';
import { requireAuth } from '../auth/session.js';
import { hydrateAtividades } from '../atividades/routes.js';

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function weekIndexOf(iso: string, isEnd = false, startIso: string | null = null): { y: number; idx: number } {
  const ref = isEnd && startIso && iso > startIso ? addDaysIso(iso, -3) : iso;
  const [y, m, d] = ref.split('-').map(Number);
  return { y, idx: (m - 1) * 4 + Math.min(3, Math.floor((d - 1) / 7)) };
}

export const painelRouter = Router();

painelRouter.use('/painel', requireAuth);

painelRouter.get('/painel/prazos', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const refDate =
      typeof req.query.hoje === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.hoje)
        ? req.query.hoje
        : new Date().toISOString().slice(0, 10);
    const limite = addDaysIso(refDate, 7);

    const itens = await withUserTx(user, async (client) => {
      const { rows } = await client.query<Record<string, unknown>>(
        `SELECT * FROM atividades
         WHERE excluida_em IS NULL
           AND status <> 'concluida'
           AND prazo IS NOT NULL
           AND prazo <= $1::date
         ORDER BY prazo ASC, codigo ASC`,
        [limite]
      );
      const hydrated = await hydrateAtividades(client, rows);
      return hydrated.filter((at) => podeVerAtividade(user, at));
    });

    res.json({
      hoje: refDate,
      limite,
      total: itens.length,
      atrasadas: itens.filter((a) => a.prazo && a.prazo < refDate).length,
      atividades: itens
    });
  } catch (err) {
    next(err);
  }
});

painelRouter.get('/painel/gantt', async (req, res, next) => {
  try {
    const user = req.user as SessionUser;
    const hoje = new Date().toISOString().slice(0, 10);
    const anoParam = Number(req.query.ano);
    const ano = Number.isInteger(anoParam) && anoParam >= 2020 && anoParam <= 2100 ? anoParam : Number(hoje.slice(0, 4));
    const setorFiltro = typeof req.query.setorId === 'string' ? req.query.setorId : null;

    const linhas = await withUserTx(user, async (client) => {
      const { rows } = await client.query<Record<string, unknown>>(
        `SELECT * FROM atividades WHERE excluida_em IS NULL ORDER BY codigo ASC`
      );
      const hydrated = await hydrateAtividades(client, rows);
      const codigoPorId = new Map(hydrated.map((a) => [a.id, a.codigo]));

      return hydrated
        .filter((at) => {
          if (!podeVerAtividade(user, at) || !at.prazo) return false;
          if (setorFiltro && at.setorId !== setorFiltro && !at.setoresCompartilhados.includes(setorFiltro)) return false;
          const startIso = at.inicio || at.prazo;
          const s = weekIndexOf(startIso, false);
          const e = weekIndexOf(at.prazo, true, startIso);
          return s.y <= ano && e.y >= ano;
        })
        .map((at) => {
          const startIso = at.inicio || at.prazo!;
          const s = weekIndexOf(startIso, false);
          const e = weekIndexOf(at.prazo!, true, startIso);
          const fromIdx = Math.max(0, Math.min(47, s.y < ano ? 0 : s.idx));
          const toIdx = Math.max(fromIdx, Math.min(47, e.y > ano ? 47 : e.idx));
          const totalChk = at.checklist.length;
          const progresso =
            at.status === 'concluida'
              ? 100
              : totalChk > 0
                ? Math.round((at.checklist.filter((c) => c.concluida).length / totalChk) * 100)
                : 0;
          const atrasada = Boolean(at.prazo! < hoje && at.status !== 'concluida');
          return {
            id: at.id,
            codigo: at.codigo,
            titulo: at.titulo,
            frente: at.frente || at.subsetor || 'Geral',
            prioridade: at.prioridade,
            caminhoCritico: at.caminhoCritico,
            status: at.status,
            responsavel: at.responsavel,
            dependencias: [
              ...at.dependeDe.map((id) => codigoPorId.get(id)).filter(Boolean),
              ...(at.dependenciaNota ? [at.dependenciaNota] : [])
            ].join(', ') || '—',
            inicio: startIso,
            prazo: at.prazo,
            fromIdx,
            toIdx,
            periodo: fromIdx === toIdx ? `S${fromIdx + 1}` : `S${fromIdx + 1}–S${toIdx + 1}`,
            progresso,
            atrasada
          };
        })
        .sort((a, b) => a.fromIdx - b.fromIdx || a.toIdx - b.toIdx || a.codigo.localeCompare(b.codigo));
    });

    const total = linhas.length;
    const indicadores = {
      total,
      concluidas: linhas.filter((l) => l.status === 'concluida').length,
      emAndamento: linhas.filter((l) => l.status === 'em_andamento').length,
      caminhoCritico: linhas.filter((l) => l.caminhoCritico).length,
      atrasadas: linhas.filter((l) => l.atrasada).length,
      progressoMedio:
        total > 0 ? Number((linhas.reduce((acc, l) => acc + l.progresso, 0) / total).toFixed(1)) : 0
    };

    res.json({ ano, indicadores, linhas });
  } catch (err) {
    next(err);
  }
});
