import path from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';
import { ATIVIDADES_ELETRICA } from '../data/planejamentoEletrica.js';
import { ATIVIDADES_NAVAL } from '../data/planejamentoNaval.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const isPreview = process.argv.includes('--preview');

interface RawChecklist {
  id: string;
  texto: string;
  concluida?: boolean;
}

interface RawActivity {
  id: string;
  codigo: string;
  titulo: string;
  descricao?: string;
  setorId: string;
  subsetor?: string;
  visibilidade?: 'setor' | 'subsetor';
  setoresCompartilhados?: string[];
  status?: string;
  prioridade?: string;
  caminhoCritico?: boolean;
  responsaveisTodos?: boolean;
  responsaveisIds?: string[];
  inicio?: string | null;
  prazo?: string | null;
  dependeDe?: string[];
  dependenciaNota?: string;
  resultado?: string;
  linkResultado?: string;
  checklist?: RawChecklist[];
}

function extrairFrente(descricao?: string): string {
  const m = (descricao || '').match(/\[Frente:\s*([^·\]]+)/i);
  return m && m[1] ? m[1].trim() : '';
}

const atividadesNaval = ATIVIDADES_NAVAL as RawActivity[];
const atividadesEletrica = ATIVIDADES_ELETRICA as RawActivity[];
const atividadesCarga = [...atividadesEletrica, ...atividadesNaval];

console.log('=== Prévia de Carga Inicial — Portal Leviatã ===');
console.log('Elétrica:', atividadesEletrica.length, 'atividades');
console.log('Mecânica Naval:', atividadesNaval.length, 'atividades');

if (isPreview) {
  process.exit(0);
}

const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL não configurada. Conecte o Neon Postgres na Vercel e rode `vercel env pull .env.local --yes`.');
  process.exit(1);
}

async function runSeed() {
  const client = new pg.Client({ connectionString });
  await client.connect();
  const atividadesNovas = new Set<string>();
  let atividadesInseridas = 0;
  let checklistInseridos = 0;

  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.cargo', 'system', true)");

    const { rows: existentes } = await client.query<{ id: string }>(
      'SELECT id FROM atividades WHERE id = ANY($1::text[])',
      [atividadesCarga.map((atividade) => atividade.id)]
    );
    const idsExistentes = new Set(existentes.map((atividade) => atividade.id));
    const responsaveis = [...new Set(atividadesCarga
      .filter((atividade) => !idsExistentes.has(atividade.id) && !atividade.responsaveisTodos)
      .flatMap((atividade) => atividade.responsaveisIds || []))];
    const { rows: membros } = await client.query<{ id: string }>(
      'SELECT id FROM membros WHERE id = ANY($1::text[])',
      [responsaveis]
    );
    const idsMembros = new Set(membros.map((membro) => membro.id));
    const pendentes = responsaveis.filter((id) => !idsMembros.has(id));
    if (pendentes.length) {
      throw new Error('Cadastre ou concilie os responsáveis reais antes da carga: ' + pendentes.join(', '));
    }

    for (const at of atividadesCarga) {
      const res = await client.query(
        `INSERT INTO atividades (
          id, origem_chave, ciclo_id, codigo, titulo, descricao, frente,
          setor_id, subsetor, visibilidade, status, prioridade, caminho_critico,
          responsaveis_todos, inicio, prazo, dependencia_nota, resultado, link_resultado
        ) VALUES (
          $1, $1, 'ciclo-2027', $2, $3, $4, $5,
          $6, $7, $8, $9, $10, $11,
          $12, $13, $14, $15, $16, $17
        ) ON CONFLICT (id) DO NOTHING`,
        [
          at.id, at.codigo, at.titulo, at.descricao || '', extrairFrente(at.descricao),
          at.setorId, at.subsetor || '', at.visibilidade || 'setor',
          at.status || 'a_fazer', at.prioridade || 'media', Boolean(at.caminhoCritico),
          Boolean(at.responsaveisTodos), at.inicio ?? null, at.prazo ?? null,
          at.dependenciaNota || '', at.resultado || '', at.linkResultado || ''
        ]
      );
      if (!res.rowCount) continue;
      atividadesInseridas += res.rowCount;
      atividadesNovas.add(at.id);

      {
        if (!at.responsaveisTodos) {
          for (const rid of at.responsaveisIds || []) {
            await client.query(
              `INSERT INTO atividade_responsaveis (atividade_id, membro_id)
               VALUES ($1, $2) ON CONFLICT DO NOTHING`,
              [at.id, rid]
            );
          }
        }
        for (const sid of at.setoresCompartilhados || []) {
          await client.query(
            `INSERT INTO atividade_setores_compartilhados (atividade_id, setor_id)
             VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [at.id, sid]
          );
        }
      }

      for (const [idx, chk] of (at.checklist || []).entries()) {
        const cres = await client.query(
          `INSERT INTO atividade_checklist (id, atividade_id, texto, ordem, concluida)
           VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING`,
          [chk.id, at.id, chk.texto, idx, Boolean(chk.concluida)]
        );
        checklistInseridos += cres.rowCount || 0;
      }
    }

    // Inserir dependências após todas as atividades existirem
    for (const at of atividadesCarga) {
      if (!atividadesNovas.has(at.id)) continue;
      for (const depId of at.dependeDe || []) {
        await client.query(
          `INSERT INTO atividade_dependencias (atividade_id, depende_de_id)
           VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [at.id, depId]
        );
      }
    }

    await client.query('COMMIT');
    console.log('');
    console.log(`Carga concluída (idempotente):`);
    console.log(`  - Novas atividades: ${atividadesInseridas}`);
    console.log(`  - Novas subtarefas: ${checklistInseridos}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    await client.end();
  }
}

runSeed().catch((err) => {
  console.error('Falha ao executar carga inicial:', err);
  process.exit(1);
});
