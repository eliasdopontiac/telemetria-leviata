import { Router } from 'express';
import { isDatabaseConfigured, withUserTx } from '../../db.js';
import type { SessionUser } from '../../lib/permissions.js';
import { requireAuth } from '../auth/session.js';

function formatIsoDate(value: string | Date): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

interface EventoCalendarioRow {
  id: string;
  titulo: string;
  tipo: 'academico' | 'teste' | 'reuniao' | 'entrega';
  categoria: string;
  origem: 'uea_oficial' | 'manual';
  inicio: string | Date;
  fim: string | Date;
  setor_id: string | null;
  subsetor: string;
  visibilidade: 'equipe' | 'setor' | 'subsetor';
  descricao: string;
}

export const calendarioRouter = Router();

calendarioRouter.use('/calendario', requireAuth);

calendarioRouter.get('/calendario/eventos', async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Banco de dados ainda não configurado.' });
      return;
    }

    const user = req.user as SessionUser;
    const eventos = await withUserTx(user, async (client) => {
      const { rows } = await client.query<EventoCalendarioRow>(
        `SELECT
           id, titulo, tipo, categoria, origem,
           inicio, fim, setor_id, subsetor, visibilidade, descricao
         FROM eventos_calendario
         ORDER BY inicio ASC, fim ASC, titulo ASC`
      );
      return rows.map((r) => ({
        id: r.id,
        titulo: r.titulo,
        tipo: r.tipo,
        categoria: r.categoria || '',
        origem: r.origem,
        automatico: r.origem === 'uea_oficial',
        inicio: formatIsoDate(r.inicio),
        fim: formatIsoDate(r.fim),
        setorId: r.setor_id,
        subsetor: r.subsetor || '',
        visibilidade: r.visibilidade,
        descricao: r.descricao || ''
      }));
    });

    res.json({ eventos });
  } catch (err) {
    next(err);
  }
});
