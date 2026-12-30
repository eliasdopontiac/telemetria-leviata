import express, { type ErrorRequestHandler } from 'express';
import cookieParser from 'cookie-parser';
import { getPool, isDatabaseConfigured } from './db.js';
import { authRouter } from './modules/auth/routes.js';
import { membrosRouter } from './modules/membros/routes.js';
import { atividadesRouter } from './modules/atividades/routes.js';
import { calendarioRouter } from './modules/calendario/routes.js';
import { montagemRouter } from './modules/montagem/routes.js';
import { painelRouter } from './modules/painel/routes.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

app.get('/api/health', async (_req, res) => {
  const dbConfigured = isDatabaseConfigured();
  let database: 'connected' | 'not_configured' | 'error' = 'not_configured';

  if (dbConfigured) {
    try {
      await getPool().query('SELECT 1');
      database = 'connected';
    } catch {
      database = 'error';
    }
  }

  res.status(database === 'error' ? 503 : 200).json({
    ok: database !== 'error',
    service: 'portal-leviata-api',
    database,
    authMode: 'native-password-invite'
  });
});

app.use('/api', authRouter);
app.use('/api', membrosRouter);
app.use('/api', atividadesRouter);
app.use('/api', calendarioRouter);
app.use('/api', montagemRouter);
app.use('/api', painelRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Rota da API não encontrada.' });
});

const handleError: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const status = typeof err?.status === 'number' ? err.status : 500;
  if (status >= 500) {
    console.error('[api-error]', err);
  }
  const message =
    status >= 500
      ? 'Erro interno do servidor.'
      : err instanceof Error
        ? err.message
        : 'Requisição inválida.';
  res.status(status).json({ error: message });
};

app.use(handleError);

export default app;
