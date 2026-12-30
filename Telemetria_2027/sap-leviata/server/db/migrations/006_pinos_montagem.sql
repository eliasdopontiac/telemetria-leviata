CREATE TABLE IF NOT EXISTS montagem_pinos (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL CHECK (length(nome) BETWEEN 1 AND 80),
  x DOUBLE PRECISION NOT NULL CHECK (x BETWEEN 4 AND 96),
  y DOUBLE PRECISION NOT NULL CHECK (y BETWEEN 7 AND 93),
  atividade_ids TEXT[] NOT NULL DEFAULT '{}',
  setor_id TEXT REFERENCES setores(id),
  autor_id TEXT REFERENCES membros(id),
  versao INTEGER NOT NULL DEFAULT 1
);

INSERT INTO montagem_pinos (id, nome, x, y, atividade_ids) VALUES
  ('caixa-eletrica', 'Caixa elétrica', 29, 76, ARRAY['nv-est-05','nv-est-09','taiga-el-166']),
  ('volante', 'Volante', 49, 20, ARRAY['taiga-el-180'])
ON CONFLICT (id) DO NOTHING;

ALTER TABLE montagem_pinos ENABLE ROW LEVEL SECURITY;
CREATE POLICY montagem_leitura ON montagem_pinos FOR SELECT
  USING (NULLIF(current_setting('app.user_id', true), '') IS NOT NULL);
CREATE POLICY montagem_insercao ON montagem_pinos FOR INSERT
  WITH CHECK (
    current_setting('app.cargo', true) IN ('Capitão', 'Desenvolvedor')
    OR (current_setting('app.cargo', true) IN ('Líder', 'Gerente')
        AND setor_id = current_setting('app.setor_id', true))
  );
CREATE POLICY montagem_atualizacao ON montagem_pinos FOR UPDATE
  USING (
    current_setting('app.cargo', true) IN ('Capitão', 'Desenvolvedor')
    OR (current_setting('app.cargo', true) IN ('Líder', 'Gerente')
        AND (setor_id IS NULL OR setor_id = current_setting('app.setor_id', true)))
  )
  WITH CHECK (
    current_setting('app.cargo', true) IN ('Capitão', 'Desenvolvedor')
    OR (current_setting('app.cargo', true) IN ('Líder', 'Gerente')
        AND (setor_id IS NULL OR setor_id = current_setting('app.setor_id', true)))
  );
GRANT SELECT, INSERT, UPDATE ON montagem_pinos TO portal_app;
