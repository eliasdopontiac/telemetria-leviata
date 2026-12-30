import path from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';
import { generateRandomToken, hashToken } from '../src/modules/auth/session.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

function getArg(name: string): string | null {
  const prefix = `--${name}=`;
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length).trim() : null;
}

const id = getArg('id');
const nome = getArg('nome');
const email = getArg('email');
const setorId = getArg('setor') || 'equipe';
const subsetor = getArg('subsetor') || '';
const cargo = getArg('cargo') || 'Membro';
const baseUrl = (getArg('base-url') || 'https://portal-leviata.vercel.app').replace(/\/+$/, '');

if (!id && !email) {
  console.log('Uso:');
  console.log('  npm run auth:invite -- --id=usr-nav-felipe --email=felipe@dominio.com');
  console.log('  npm run auth:invite -- --id=usr-elias --nome="Elias" --email=seu@email.com --setor=equipe --subsetor="Coordenação Geral" --cargo=Capitão');
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL não configurada.');
  process.exit(1);
}

async function run() {
  const rawToken = generateRandomToken(32);
  const tokenHash = hashToken(rawToken);
  const expiraEm = new Date(Date.now() + 72 * 60 * 60 * 1000);

  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.cargo', 'system', true)");

    let targetId = id;
    if (targetId) {
      const existing = await client.query<{ id: string; email: string | null }>(
        'SELECT id, email FROM membros WHERE id = $1 LIMIT 1',
        [targetId]
      );
      if (existing.rowCount === 0) {
        if (!nome || !email) {
          throw new Error('Para criar um novo membro, informe --nome e --email.');
        }
        const iniciais = nome
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join('');
        await client.query(
          `INSERT INTO membros (id, nome, email, iniciais, setor_id, subsetor, cargo, ativo, convite_token_hash, convite_expira_em)
           VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, $8, $9)`,
          [targetId, nome, email, iniciais, setorId, subsetor, cargo, tokenHash, expiraEm.toISOString()]
        );
      } else {
        if (!email && !existing.rows[0].email) {
          throw new Error('Este membro ainda não tem e-mail real cadastrado. Informe --email=<email-real> antes de gerar o convite.');
        }
        await client.query(
          `UPDATE membros
           SET email = COALESCE($2, email),
               convite_token_hash = $3,
               convite_expira_em = $4,
               ativo = TRUE,
               atualizado_em = NOW()
           WHERE id = $1`,
          [targetId, email, tokenHash, expiraEm.toISOString()]
        );
      }
    } else {
      const existing = await client.query<{ id: string }>(
        'SELECT id FROM membros WHERE LOWER(email) = LOWER($1) LIMIT 1',
        [email]
      );
      if (existing.rowCount === 0) {
        throw new Error('Nenhum membro encontrado com este e-mail. Passe --id e --nome para criar.');
      }
      targetId = existing.rows[0].id;
      await client.query(
        `UPDATE membros
         SET convite_token_hash = $2,
             convite_expira_em = $3,
             ativo = TRUE,
             atualizado_em = NOW()
         WHERE id = $1`,
        [targetId, tokenHash, expiraEm.toISOString()]
      );
    }

    await client.query('COMMIT');
    console.log(`Convite gerado para ${targetId} (expira em ${expiraEm.toISOString()}):`);
    console.log(`${baseUrl}/#/login?convite=${rawToken}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error('Erro ao gerar convite:', err);
  process.exit(1);
});
