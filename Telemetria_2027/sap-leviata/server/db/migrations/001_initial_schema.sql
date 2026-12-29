-- Portal Leviatã — Esquema inicial (Entrega 1 e base da Entrega 2)
-- Datas civis (prazos/aniversários) usam DATE; instantes de auditoria usam TIMESTAMPTZ.

CREATE TABLE IF NOT EXISTS setores (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  subsetores TEXT[] NOT NULL DEFAULT '{}'
);

INSERT INTO setores (id, nome, subsetores) VALUES
  ('mecanica-naval', 'Mecânica Naval', ARRAY['Estruturas', 'Propulsão', 'Ergonomia']),
  ('eletrica', 'Elétrica Embarcada', ARRAY['Telemetria', 'Acionamentos', 'Potência']),
  ('gestao', 'Gestão Estratégica', ARRAY['Financeiro', 'Gestão de Projetos', 'Gestão de Pessoas']),
  ('marketing', 'Marketing', ARRAY['Design e Identidade Visual', 'Produção Audiovisual']),
  ('equipe', 'Equipe Leviatã', ARRAY['Coordenação Geral'])
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS membros (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  iniciais TEXT NOT NULL,
  data_nascimento DATE,
  setor_id TEXT NOT NULL REFERENCES setores(id),
  subsetor TEXT NOT NULL DEFAULT '',
  cargo TEXT NOT NULL CHECK (cargo IN ('Membro', 'Líder', 'Gerente', 'Capitão')),
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  permissoes JSONB NOT NULL DEFAULT '{}'::jsonb,
  google_sub TEXT UNIQUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessoes (
  id TEXT PRIMARY KEY, -- SHA-256 hex do token aleatório enviado no cookie HttpOnly
  membro_id TEXT NOT NULL REFERENCES membros(id) ON DELETE CASCADE,
  criada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expira_em TIMESTAMPTZ NOT NULL,
  revogada_em TIMESTAMPTZ,
  ip TEXT,
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_sessoes_membro ON sessoes(membro_id);

CREATE TABLE IF NOT EXISTS ciclos (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  ano INTEGER NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO ciclos (id, nome, ano, ativo) VALUES
  ('ciclo-2027', 'Temporada 2027', 2027, TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS atividades (
  id TEXT PRIMARY KEY,
  origem_chave TEXT UNIQUE,
  ciclo_id TEXT NOT NULL REFERENCES ciclos(id) DEFAULT 'ciclo-2027',
  codigo TEXT NOT NULL,
  titulo TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  frente TEXT NOT NULL DEFAULT '',
  setor_id TEXT NOT NULL REFERENCES setores(id),
  subsetor TEXT NOT NULL DEFAULT '',
  visibilidade TEXT NOT NULL DEFAULT 'setor' CHECK (visibilidade IN ('setor', 'subsetor')),
  status TEXT NOT NULL DEFAULT 'a_fazer' CHECK (status IN ('a_fazer', 'em_andamento', 'aguardando_material', 'concluida')),
  prioridade TEXT NOT NULL DEFAULT 'media' CHECK (prioridade IN ('critica', 'alta', 'media', 'baixa')),
  caminho_critico BOOLEAN NOT NULL DEFAULT FALSE,
  responsaveis_todos BOOLEAN NOT NULL DEFAULT FALSE,
  inicio DATE,
  prazo DATE,
  dependencia_nota TEXT NOT NULL DEFAULT '',
  resultado TEXT NOT NULL DEFAULT '',
  link_resultado TEXT NOT NULL DEFAULT '',
  resultado_atualizado_por TEXT,
  resultado_atualizado_em TIMESTAMPTZ,
  entrega_registrada JSONB,
  encerrada_em TIMESTAMPTZ,
  versao INTEGER NOT NULL DEFAULT 1,
  excluida_em TIMESTAMPTZ,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_atividades_setor_ativas ON atividades(setor_id, excluida_em);
CREATE INDEX IF NOT EXISTS idx_atividades_prazo ON atividades(prazo);
CREATE INDEX IF NOT EXISTS idx_atividades_ciclo ON atividades(ciclo_id);

CREATE TABLE IF NOT EXISTS atividade_responsaveis (
  atividade_id TEXT NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
  membro_id TEXT NOT NULL REFERENCES membros(id) ON DELETE CASCADE,
  PRIMARY KEY (atividade_id, membro_id)
);

CREATE TABLE IF NOT EXISTS atividade_setores_compartilhados (
  atividade_id TEXT NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
  setor_id TEXT NOT NULL REFERENCES setores(id) ON DELETE CASCADE,
  PRIMARY KEY (atividade_id, setor_id)
);

CREATE TABLE IF NOT EXISTS atividade_dependencias (
  atividade_id TEXT NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
  depende_de_id TEXT NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
  PRIMARY KEY (atividade_id, depende_de_id),
  CHECK (atividade_id <> depende_de_id)
);

CREATE TABLE IF NOT EXISTS atividade_checklist (
  id TEXT PRIMARY KEY,
  atividade_id TEXT NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
  texto TEXT NOT NULL,
  ordem INTEGER NOT NULL DEFAULT 0,
  concluida BOOLEAN NOT NULL DEFAULT FALSE,
  responsavel_id TEXT REFERENCES membros(id) ON DELETE SET NULL,
  prazo DATE,
  concluida_por_id TEXT REFERENCES membros(id) ON DELETE SET NULL,
  concluida_em TIMESTAMPTZ,
  atividade_vinculada_id TEXT REFERENCES atividades(id) ON DELETE SET NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_checklist_atividade ON atividade_checklist(atividade_id, ordem);

CREATE TABLE IF NOT EXISTS atividade_comentarios (
  id TEXT PRIMARY KEY,
  atividade_id TEXT NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
  autor_id TEXT REFERENCES membros(id) ON DELETE SET NULL,
  autor_nome TEXT NOT NULL,
  texto TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comentarios_atividade ON atividade_comentarios(atividade_id, criado_em);

CREATE TABLE IF NOT EXISTS atividade_historico (
  id TEXT PRIMARY KEY,
  atividade_id TEXT NOT NULL REFERENCES atividades(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  descricao TEXT NOT NULL,
  motivo TEXT NOT NULL DEFAULT '',
  autor_id TEXT REFERENCES membros(id) ON DELETE SET NULL,
  autor_nome TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_historico_atividade ON atividade_historico(atividade_id, criado_em DESC);

-- Tabela append-only para trilha de auditoria geral da API
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  ator_id TEXT,
  acao TEXT NOT NULL,
  entidade TEXT NOT NULL,
  entidade_id TEXT,
  diff JSONB,
  ip TEXT,
  user_agent TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entidade ON audit_logs(entidade, entidade_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_criado ON audit_logs(criado_em DESC);

-- Row-Level Security (defesa em profundidade junto com autorização na API)
ALTER TABLE atividades ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS atividades_select_policy ON atividades;
CREATE POLICY atividades_select_policy ON atividades
  FOR SELECT
  USING (
    current_setting('app.cargo', true) IN ('Capitão', 'system')
    OR (
      setor_id = current_setting('app.setor_id', true)
      AND (
        visibilidade = 'setor'
        OR subsetor = ''
        OR subsetor = current_setting('app.subsetor', true)
      )
    )
    OR EXISTS (
      SELECT 1
      FROM atividade_setores_compartilhados asc_rel
      WHERE asc_rel.atividade_id = atividades.id
        AND asc_rel.setor_id = current_setting('app.setor_id', true)
    )
  );

DROP POLICY IF EXISTS atividades_write_policy ON atividades;
CREATE POLICY atividades_write_policy ON atividades
  FOR ALL
  USING (
    current_setting('app.cargo', true) IN ('Capitão', 'system')
    OR setor_id = current_setting('app.setor_id', true)
    OR EXISTS (
      SELECT 1
      FROM atividade_setores_compartilhados asc_rel
      WHERE asc_rel.atividade_id = atividades.id
        AND asc_rel.setor_id = current_setting('app.setor_id', true)
    )
  )
  WITH CHECK (
    current_setting('app.cargo', true) IN ('Capitão', 'system')
    OR setor_id = current_setting('app.setor_id', true)
    OR EXISTS (
      SELECT 1
      FROM atividade_setores_compartilhados asc_rel
      WHERE asc_rel.atividade_id = atividades.id
        AND asc_rel.setor_id = current_setting('app.setor_id', true)
    )
  );
