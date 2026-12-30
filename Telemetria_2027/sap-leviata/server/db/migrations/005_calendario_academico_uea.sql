-- Portal Leviatã — Calendário Acadêmico Oficial UEA (2026/2, 2027/1, 2027/2 e início de 2028/1)
-- Fonte: PROGRAD/UEA — Resoluções Nº 061/2025 e Nº 052/2026 (CONSUNIV), versão atualizada em 16/11/2026.

CREATE TABLE IF NOT EXISTS eventos_calendario (
  id TEXT PRIMARY KEY,
  titulo TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('academico', 'teste', 'reuniao', 'entrega')),
  categoria TEXT NOT NULL DEFAULT '',
  origem TEXT NOT NULL DEFAULT 'manual' CHECK (origem IN ('uea_oficial', 'manual')),
  inicio DATE NOT NULL,
  fim DATE NOT NULL,
  setor_id TEXT REFERENCES setores(id) ON DELETE SET NULL,
  subsetor TEXT NOT NULL DEFAULT '',
  visibilidade TEXT NOT NULL DEFAULT 'equipe' CHECK (visibilidade IN ('equipe', 'setor', 'subsetor')),
  descricao TEXT NOT NULL DEFAULT '',
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (fim >= inicio)
);

CREATE INDEX IF NOT EXISTS idx_eventos_calendario_datas ON eventos_calendario (inicio, fim);
CREATE INDEX IF NOT EXISTS idx_eventos_calendario_tipo ON eventos_calendario (tipo);

ALTER TABLE eventos_calendario ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS eventos_calendario_select_policy ON eventos_calendario;
CREATE POLICY eventos_calendario_select_policy ON eventos_calendario
  FOR SELECT
  USING (
    visibilidade = 'equipe'
    OR current_setting('app.cargo', true) IN ('Capitão', 'Desenvolvedor', 'system')
    OR (
      setor_id = current_setting('app.setor_id', true)
      AND (
        visibilidade = 'setor'
        OR subsetor = ''
        OR subsetor = current_setting('app.subsetor', true)
      )
    )
  );

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'portal_app') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON eventos_calendario TO portal_app;
  END IF;
END
$$;

INSERT INTO eventos_calendario (id, titulo, tipo, categoria, origem, inicio, fim, setor_id, subsetor, visibilidade, descricao)
VALUES
  -- 2026/2 (8 eventos)
  ('uea-2026-fer-finados', 'Feriado Nacional — Finados', 'academico', 'feriado', 'uea_oficial', '2026-11-02', '2026-11-02', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2026/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2026-fer-republica', 'Feriado Nacional — Proclamação da República', 'academico', 'feriado', 'uea_oficial', '2026-11-15', '2026-11-15', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2026/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2026-fer-consciencia', 'Feriado Estadual — Dia da Consciência Negra', 'academico', 'feriado', 'uea_oficial', '2026-11-20', '2026-11-20', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2026/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2026-fer-conceicao', 'Feriado Estadual — N. S. da Conceição (Padroeira do Amazonas)', 'academico', 'feriado', 'uea_oficial', '2026-12-08', '2026-12-08', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2026/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2026-2-termino-letivo', 'Término do Período Letivo 2026/2 (100 dias letivos)', 'academico', 'periodo_letivo', 'uea_oficial', '2026-12-12', '2026-12-12', NULL, '', 'equipe', 'Término do Período Letivo 2026/2 para os cursos de graduação de oferta regular (Anexo I — Resolução Nº 027/2026).'),
  ('uea-2026-2-provas-finais', 'Provas Finais (2026/2)', 'academico', 'provas_finais', 'uea_oficial', '2026-12-14', '2026-12-19', NULL, '', 'equipe', 'Período das Provas Finais, cursos de graduação, oferta regular, Período Letivo 2026/2.'),
  ('uea-2026-2-recesso', 'Recesso Escolar (2026/2 → 2027/1)', 'academico', 'recesso', 'uea_oficial', '2026-12-22', '2027-02-20', NULL, '', 'equipe', 'Recesso escolar entre os períodos letivos 2026/2 e 2027/1 (cursos de graduação, oferta regular).'),
  ('uea-2026-fer-natal', 'Feriado Nacional — Natal', 'academico', 'feriado', 'uea_oficial', '2026-12-25', '2026-12-25', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2026/2 — Cursos de Graduação de Oferta Regular.'),

  -- 2027/1 (23 eventos)
  ('uea-2027-fer-confraternizacao', 'Feriado Nacional — Confraternização Universal', 'academico', 'feriado', 'uea_oficial', '2027-01-01', '2027-01-01', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/1 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-1-proc-mat-periodizados', 'Processamento de matrícula — Veteranos periodizados (2027/1)', 'academico', 'matricula', 'uea_oficial', '2027-01-05', '2027-01-06', NULL, '', 'equipe', 'Processamento de matrícula, estudantes veteranos periodizados, cursos de graduação, oferta regular, Período Letivo 2027/1 (Res. nº 015/2011).'),
  ('uea-2027-1-ajuste-periodizados', 'Solicitação de ajuste de matrícula on-line — Veteranos periodizados (2027/1)', 'academico', 'matricula', 'uea_oficial', '2027-01-07', '2027-01-08', NULL, '', 'equipe', 'Solicitação de ajuste de matrícula on-line, estudantes veteranos periodizados, cursos de graduação, oferta regular, Período Letivo 2027/1 (Res. nº 015/2011).'),
  ('uea-2027-1-proc-ajuste-periodizados', 'Processamento e resultado de ajuste de matrícula — Periodizados (2027/1)', 'academico', 'matricula', 'uea_oficial', '2027-01-09', '2027-01-09', NULL, '', 'equipe', 'Processamento e divulgação do resultado de ajustes de matrícula on-line, estudantes veteranos periodizados, Período Letivo 2027/1 (Res. nº 015/2011).'),
  ('uea-2027-1-ajuste-desperiodizados-1', 'Solicitação de ajuste de matrícula on-line — Veteranos desperiodizados (1ª etapa, 2027/1)', 'academico', 'matricula', 'uea_oficial', '2027-01-12', '2027-01-14', NULL, '', 'equipe', 'Solicitação de ajuste de matrícula on-line, estudantes veteranos desperiodizados, cursos de graduação, oferta regular, Período Letivo 2027/1 (Res. nº 015/2011).'),
  ('uea-2027-1-proc-desperiodizados-1', 'Processamento e resultado de ajuste de matrícula — Desperiodizados (1ª etapa, 2027/1)', 'academico', 'matricula', 'uea_oficial', '2027-01-15', '2027-01-16', NULL, '', 'equipe', 'Processamento e divulgação de resultado de ajustes de matrícula, estudantes veteranos desperiodizados, oferta regular, Período Letivo 2027/1 (Res. nº 015/2011).'),
  ('uea-2027-1-ajuste-desperiodizados-2', 'Solicitação de ajuste de matrícula on-line — Veteranos desperiodizados (2ª etapa, 2027/1)', 'academico', 'matricula', 'uea_oficial', '2027-01-19', '2027-01-21', NULL, '', 'equipe', 'Solicitação de ajuste de matrícula on-line, estudantes veteranos desperiodizados, cursos de graduação, oferta regular, Período Letivo 2027/1 (Res. nº 015/2011).'),
  ('uea-2027-1-proc-desperiodizados-2', 'Processamento e resultado de ajuste de matrícula — Desperiodizados (2ª etapa, 2027/1)', 'academico', 'matricula', 'uea_oficial', '2027-01-22', '2027-01-23', NULL, '', 'equipe', 'Processamento e divulgação de resultado de ajustes de matrícula on-line, estudantes veteranos desperiodizados, oferta regular, Período Letivo 2027/1 (Res. nº 015/2011).'),
  ('uea-2027-1-recurso-matricula', 'Recurso administrativo on-line — Ajustes de matrícula (desperiodizados, 2027/1)', 'academico', 'matricula', 'uea_oficial', '2027-01-25', '2027-01-28', NULL, '', 'equipe', 'Solicitação de recurso administrativo on-line em face de erro institucional no processo de ajustes de matrícula, veteranos desperiodizados, Período Letivo 2027/1 (Res. nº 015/2011).'),
  ('uea-2027-1-proc-recurso-matricula', 'Processamento e resultado de recurso administrativo on-line — Matrícula (2027/1)', 'academico', 'matricula', 'uea_oficial', '2027-01-29', '2027-02-07', NULL, '', 'equipe', 'Processamento, divulgação e registro de resultado de recurso administrativo on-line, Período Letivo 2027/1 (Res. nº 015/2011).'),
  ('uea-2027-fer-carnaval', 'Feriado — Carnaval', 'academico', 'feriado', 'uea_oficial', '2027-02-09', '2027-02-09', NULL, '', 'equipe', 'Feriado de Carnaval — Calendário Acadêmico UEA 2027/1.'),
  ('uea-2027-1-inicio-letivo', 'Início do Período Letivo 2027/1', 'academico', 'periodo_letivo', 'uea_oficial', '2027-02-22', '2027-02-22', NULL, '', 'equipe', 'Início do Período Letivo 2027/1, cursos de graduação, oferta regular.'),
  ('uea-2027-1-trancamento', 'Período de Trancamento de Matrícula (total ou parcial — 2027/1)', 'academico', 'trancamento', 'uea_oficial', '2027-03-23', '2027-04-02', NULL, '', 'equipe', 'Solicitação de trancamento de matrícula (total ou parcial), oferta regular, exceto ingressantes, Período Letivo 2027/1 (Res. nº 61/2017).'),
  ('uea-2027-fer-paixao', 'Feriado Nacional — Paixão de Cristo (Sexta-feira Santa)', 'academico', 'feriado', 'uea_oficial', '2027-03-26', '2027-03-26', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/1 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-1-trancamento-resultado', 'Resultado de trancamento de matrícula (2027/1)', 'academico', 'trancamento', 'uea_oficial', '2027-04-19', '2027-04-19', NULL, '', 'equipe', 'Divulgação do resultado de trancamento de matrícula (total ou parcial), oferta regular, exceto ingressantes, Período Letivo 2027/1 (Res. nº 61/2017).'),
  ('uea-2027-1-trancamento-recurso', 'Recurso de trancamento de matrícula (2027/1)', 'academico', 'trancamento', 'uea_oficial', '2027-04-20', '2027-04-21', NULL, '', 'equipe', 'Período de solicitação de recurso de trancamento de matrícula (total ou parcial), oferta regular, Período Letivo 2027/1 (Res. nº 61/2017).'),
  ('uea-2027-fer-tiradentes', 'Feriado Nacional — Tiradentes', 'academico', 'feriado', 'uea_oficial', '2027-04-21', '2027-04-21', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/1 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-1-trancamento-recurso-res', 'Resultado do recurso de trancamento de matrícula (2027/1)', 'academico', 'trancamento', 'uea_oficial', '2027-04-29', '2027-04-29', NULL, '', 'equipe', 'Divulgação do resultado de recurso de trancamento de matrícula (total ou parcial), oferta regular, Período Letivo 2027/1 (Res. nº 61/2017).'),
  ('uea-2027-fer-trabalho', 'Feriado Nacional — Dia do Trabalho', 'academico', 'feriado', 'uea_oficial', '2027-05-01', '2027-05-01', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/1 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-fer-corpus', 'Feriado Nacional — Corpus Christi', 'academico', 'feriado', 'uea_oficial', '2027-05-27', '2027-05-27', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/1 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-1-termino-letivo', 'Término do Período Letivo 2027/1 (100 dias letivos)', 'academico', 'periodo_letivo', 'uea_oficial', '2027-06-22', '2027-06-22', NULL, '', 'equipe', 'Término do Período Letivo 2027/1 para os cursos de graduação de oferta regular (100 dias letivos).'),
  ('uea-2027-1-provas-finais', 'Provas Finais (2027/1)', 'academico', 'provas_finais', 'uea_oficial', '2027-06-23', '2027-06-30', NULL, '', 'equipe', 'Período de provas finais, cursos de graduação, oferta regular, Período Letivo 2027/1.'),
  ('uea-2027-1-notas-frequencias', 'Prazo final para registro de notas e frequências (2027/1)', 'academico', 'periodo_letivo', 'uea_oficial', '2027-07-01', '2027-07-01', NULL, '', 'equipe', 'Prazo final para registro de notas e frequências do Período Letivo 2027/1.'),

  -- 2027/2 (30 eventos)
  ('uea-2027-1-recesso', 'Recesso Escolar (2027/1 → 2027/2)', 'academico', 'recesso', 'uea_oficial', '2027-07-02', '2027-08-01', NULL, '', 'equipe', 'Recesso escolar entre os períodos letivos 2027/1 e 2027/2 (cursos de graduação, oferta regular).'),
  ('uea-2027-2-proc-mat-periodizados', 'Processamento de matrícula — Veteranos periodizados (2027/2)', 'academico', 'matricula', 'uea_oficial', '2027-07-05', '2027-07-07', NULL, '', 'equipe', 'Processamento de matrícula, estudantes veteranos periodizados, cursos de graduação, oferta regular, Período Letivo 2027/2 (Res. nº 015/2011).'),
  ('uea-2027-2-ajuste-periodizados', 'Solicitação de ajuste de matrícula on-line — Veteranos periodizados (2027/2)', 'academico', 'matricula', 'uea_oficial', '2027-07-08', '2027-07-10', NULL, '', 'equipe', 'Solicitação de ajuste de matrícula on-line, estudantes veteranos periodizados, cursos de graduação, oferta regular, Período Letivo 2027/2 (Res. nº 015/2011).'),
  ('uea-2027-2-proc-ajuste-periodizados', 'Processamento e resultado de ajuste de matrícula (2027/2)', 'academico', 'matricula', 'uea_oficial', '2027-07-12', '2027-07-12', NULL, '', 'equipe', 'Processamento e divulgação de resultado de ajustes de matrícula, cursos de graduação, oferta regular, Período Letivo 2027/2 (Res. nº 015/2011).'),
  ('uea-2027-2-ajuste-desperiodizados-1', 'Solicitação de ajuste de matrícula on-line — Veteranos desperiodizados (1ª etapa, 2027/2)', 'academico', 'matricula', 'uea_oficial', '2027-07-13', '2027-07-15', NULL, '', 'equipe', 'Solicitação de ajuste de matrícula on-line, estudantes veteranos desperiodizados, cursos de graduação, oferta regular, Período Letivo 2027/2 (Res. nº 015/2011).'),
  ('uea-2027-2-proc-desperiodizados-1', 'Processamento e resultado de ajuste de matrícula — Desperiodizados (1ª etapa, 2027/2)', 'academico', 'matricula', 'uea_oficial', '2027-07-16', '2027-07-16', NULL, '', 'equipe', 'Processamento e divulgação de resultado de ajustes de matrícula, estudantes veteranos desperiodizados, oferta regular, Período Letivo 2027/2 (Res. nº 015/2011).'),
  ('uea-2027-2-ajuste-desperiodizados-2', 'Solicitação de ajuste de matrícula on-line — Veteranos desperiodizados (2ª etapa, 2027/2)', 'academico', 'matricula', 'uea_oficial', '2027-07-19', '2027-07-21', NULL, '', 'equipe', 'Solicitação de ajuste de matrícula on-line, estudantes veteranos desperiodizados, cursos de graduação, oferta regular, Período Letivo 2027/2 (Res. nº 015/2011).'),
  ('uea-2027-2-proc-desperiodizados-2', 'Processamento e resultado de ajuste de matrícula — Desperiodizados (2ª etapa, 2027/2)', 'academico', 'matricula', 'uea_oficial', '2027-07-22', '2027-07-22', NULL, '', 'equipe', 'Processamento e divulgação de resultado de ajustes de matrícula, estudantes veteranos desperiodizados, oferta regular, Período Letivo 2027/2 (Res. nº 015/2011).'),
  ('uea-2027-2-recurso-matricula', 'Recurso administrativo on-line — Ajustes de matrícula (desperiodizados, 2027/2)', 'academico', 'matricula', 'uea_oficial', '2027-07-23', '2027-07-24', NULL, '', 'equipe', 'Solicitação de recurso administrativo on-line em face de erro institucional no processo de ajustes de matrícula, veteranos desperiodizados, Período Letivo 2027/2 (Res. nº 015/2011).'),
  ('uea-2027-2-proc-recurso-matricula', 'Processamento e resultado de recurso administrativo on-line — Matrícula (2027/2)', 'academico', 'matricula', 'uea_oficial', '2027-07-26', '2027-07-26', NULL, '', 'equipe', 'Processamento, divulgação e registro de resultado de recurso administrativo on-line, Período Letivo 2027/2 (Res. nº 015/2011).'),
  ('uea-2027-2-inicio-letivo', 'Início do Período Letivo 2027/2', 'academico', 'periodo_letivo', 'uea_oficial', '2027-08-02', '2027-08-02', NULL, '', 'equipe', 'Início do Período Letivo 2027/2, cursos de graduação, oferta regular.'),
  ('uea-2027-2-trancamento', 'Período de Trancamento de Matrícula (total ou parcial — 2027/2)', 'academico', 'trancamento', 'uea_oficial', '2027-09-01', '2027-09-10', NULL, '', 'equipe', 'Solicitação de trancamento de matrícula (total ou parcial), oferta regular, exceto ingressantes, Período Letivo 2027/2 (Res. nº 61/2017).'),
  ('uea-2027-fer-amazonas', 'Feriado Estadual — Elevação do Amazonas à categoria de Província', 'academico', 'feriado', 'uea_oficial', '2027-09-05', '2027-09-05', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-fer-independencia', 'Feriado Nacional — Independência do Brasil', 'academico', 'feriado', 'uea_oficial', '2027-09-07', '2027-09-07', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-2-trancamento-resultado', 'Resultado de trancamento de matrícula (2027/2)', 'academico', 'trancamento', 'uea_oficial', '2027-09-14', '2027-09-14', NULL, '', 'equipe', 'Divulgação do resultado de trancamento de matrícula (total ou parcial), oferta regular, exceto ingressantes, Período Letivo 2027/2 (Res. nº 61/2017).'),
  ('uea-2027-2-trancamento-recurso', 'Recurso de trancamento de matrícula (2027/2)', 'academico', 'trancamento', 'uea_oficial', '2027-09-15', '2027-09-16', NULL, '', 'equipe', 'Período de solicitação de recurso de trancamento de matrícula (total ou parcial), oferta regular, Período Letivo 2027/2 (Res. nº 61/2017).'),
  ('uea-2027-2-trancamento-recurso-res', 'Resultado do recurso de trancamento de matrícula (2027/2)', 'academico', 'trancamento', 'uea_oficial', '2027-09-24', '2027-09-24', NULL, '', 'equipe', 'Divulgação do resultado de recurso de trancamento de matrícula (total ou parcial), oferta regular, Período Letivo 2027/2 (Res. nº 61/2017).'),
  ('uea-2027-fer-aparecida', 'Feriado Nacional — Nossa Sra. Aparecida (Padroeira do Brasil)', 'academico', 'feriado', 'uea_oficial', '2027-10-12', '2027-10-12', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-fer-professor', 'Feriado Nacional — Dia do Professor', 'academico', 'feriado', 'uea_oficial', '2027-10-15', '2027-10-15', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-fer-manaus', 'Feriado Municipal — Aniversário de Manaus', 'academico', 'feriado', 'uea_oficial', '2027-10-24', '2027-10-24', NULL, '', 'equipe', 'Feriado Municipal — Aniversário de Manaus (Elevação à categoria de Cidade).'),
  ('uea-2027-fer-servidor', 'Feriado Estadual — Dia do Servidor Público', 'academico', 'feriado', 'uea_oficial', '2027-10-28', '2027-10-28', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-fer-finados', 'Feriado Nacional — Finados', 'academico', 'feriado', 'uea_oficial', '2027-11-02', '2027-11-02', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-fer-republica', 'Feriado Nacional — Proclamação da República', 'academico', 'feriado', 'uea_oficial', '2027-11-15', '2027-11-15', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-fer-consciencia', 'Feriado Nacional — Dia Nacional de Zumbi e da Consciência Negra', 'academico', 'feriado', 'uea_oficial', '2027-11-20', '2027-11-20', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-2-termino-letivo', 'Término do Período Letivo 2027/2 (100 dias letivos)', 'academico', 'periodo_letivo', 'uea_oficial', '2027-12-03', '2027-12-03', NULL, '', 'equipe', 'Término do Período Letivo 2027/2 para os cursos de graduação de oferta regular (100 dias letivos).'),
  ('uea-2027-2-provas-finais', 'Provas Finais (2027/2)', 'academico', 'provas_finais', 'uea_oficial', '2027-12-04', '2027-12-11', NULL, '', 'equipe', 'Período de provas finais, cursos de graduação, oferta regular, Período Letivo 2027/2.'),
  ('uea-2027-fer-conceicao', 'Feriado Municipal/Estadual — N. S. da Conceição (Padroeira do Amazonas)', 'academico', 'feriado', 'uea_oficial', '2027-12-08', '2027-12-08', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2027-2-notas-frequencias', 'Prazo final para registro de notas e frequências (2027/2)', 'academico', 'periodo_letivo', 'uea_oficial', '2027-12-12', '2027-12-12', NULL, '', 'equipe', 'Prazo final para registro de notas e frequências do Período Letivo 2027/2.'),
  ('uea-2027-2-recesso', 'Recesso Escolar (2027/2 → 2028/1)', 'academico', 'recesso', 'uea_oficial', '2027-12-13', '2028-02-13', NULL, '', 'equipe', 'Recesso escolar entre os períodos letivos 2027/2 e 2028/1 (cursos de graduação, oferta regular).'),
  ('uea-2027-fer-natal', 'Feriado Nacional — Natal', 'academico', 'feriado', 'uea_oficial', '2027-12-25', '2027-12-25', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2027/2 — Cursos de Graduação de Oferta Regular.'),

  -- 2028/1 (13 eventos)
  ('uea-2028-fer-confraternizacao', 'Feriado Nacional — Confraternização Universal', 'academico', 'feriado', 'uea_oficial', '2028-01-01', '2028-01-01', NULL, '', 'equipe', 'Calendário Acadêmico UEA 2028/1 — Cursos de Graduação de Oferta Regular.'),
  ('uea-2028-1-proc-mat-periodizados', 'Processamento de matrícula — Veteranos periodizados (2028/1)', 'academico', 'matricula', 'uea_oficial', '2028-01-03', '2028-01-05', NULL, '', 'equipe', 'Processamento de matrícula, estudantes veteranos periodizados, cursos de graduação, oferta regular, Período Letivo 2028/1 (Res. nº 015/2011).'),
  ('uea-2028-1-ajuste-periodizados', 'Solicitação de ajuste de matrícula on-line — Veteranos periodizados (2028/1)', 'academico', 'matricula', 'uea_oficial', '2028-01-06', '2028-01-07', NULL, '', 'equipe', 'Solicitação de ajuste de matrícula on-line, estudantes veteranos periodizados, cursos de graduação, oferta regular, Período Letivo 2028/1 (Res. nº 015/2011).'),
  ('uea-2028-1-proc-ajuste-periodizados', 'Processamento e resultado de ajuste de matrícula — Periodizados (2028/1)', 'academico', 'matricula', 'uea_oficial', '2028-01-10', '2028-01-10', NULL, '', 'equipe', 'Processamento e divulgação do resultado de ajustes de matrícula on-line, estudantes veteranos periodizados, Período Letivo 2028/1 (Res. nº 015/2011).'),
  ('uea-2028-1-ajuste-desperiodizados-1', 'Solicitação de ajuste de matrícula on-line — Veteranos desperiodizados (1ª etapa, 2028/1)', 'academico', 'matricula', 'uea_oficial', '2028-01-11', '2028-01-13', NULL, '', 'equipe', 'Solicitação de ajuste de matrícula on-line, estudantes veteranos desperiodizados, cursos de graduação, oferta regular, Período Letivo 2028/1 (Res. nº 015/2011).'),
  ('uea-2028-1-proc-desperiodizados-1', 'Processamento e resultado de ajuste de matrícula — Desperiodizados (1ª etapa, 2028/1; dias 14 e 17/01)', 'academico', 'matricula', 'uea_oficial', '2028-01-14', '2028-01-17', NULL, '', 'equipe', 'Processamento e divulgação de resultado de ajustes de matrícula, estudantes veteranos desperiodizados, oferta regular, Período Letivo 2028/1 — datas oficiais: 14 e 17/01/2028 (Res. nº 015/2011).'),
  ('uea-2028-1-ajuste-desperiodizados-2', 'Solicitação de ajuste de matrícula on-line — Veteranos desperiodizados (2ª etapa, 2028/1)', 'academico', 'matricula', 'uea_oficial', '2028-01-18', '2028-01-20', NULL, '', 'equipe', 'Solicitação de ajuste de matrícula on-line, estudantes veteranos desperiodizados, cursos de graduação, oferta regular, Período Letivo 2028/1 (Res. nº 015/2011).'),
  ('uea-2028-1-proc-desperiodizados-2', 'Processamento e resultado de ajuste de matrícula — Desperiodizados (2ª etapa, 2028/1; dias 21 e 24/01)', 'academico', 'matricula', 'uea_oficial', '2028-01-21', '2028-01-24', NULL, '', 'equipe', 'Processamento e divulgação de resultado de ajustes de matrícula on-line, estudantes veteranos desperiodizados, oferta regular, Período Letivo 2028/1 — datas oficiais: 21 e 24/01/2028 (Res. nº 015/2011).'),
  ('uea-2028-1-recurso-matricula', 'Recurso administrativo on-line — Ajustes de matrícula (desperiodizados, 2028/1)', 'academico', 'matricula', 'uea_oficial', '2028-01-25', '2028-01-28', NULL, '', 'equipe', 'Solicitação de recurso administrativo on-line em face de erro institucional no processo de ajustes de matrícula, veteranos desperiodizados, Período Letivo 2028/1 (Res. nº 015/2011).'),
  ('uea-2028-1-proc-recurso-matricula', 'Processamento e resultado de recurso administrativo on-line — Matrícula (2028/1)', 'academico', 'matricula', 'uea_oficial', '2028-01-31', '2028-02-07', NULL, '', 'equipe', 'Processamento, divulgação e registro de resultado de recurso administrativo on-line e término em 07/02/2028, Período Letivo 2028/1 (Res. nº 015/2011).'),
  ('uea-2028-1-inicio-letivo', 'Início do Período Letivo 2028/1', 'academico', 'periodo_letivo', 'uea_oficial', '2028-02-14', '2028-02-14', NULL, '', 'equipe', 'Início do Período Letivo 2028/1, cursos de graduação, oferta regular.'),
  ('uea-2028-fer-carnaval', 'Feriado — Carnaval', 'academico', 'feriado', 'uea_oficial', '2028-02-29', '2028-02-29', NULL, '', 'equipe', 'Feriado de Carnaval — Calendário Acadêmico UEA 2028/1.'),
  ('uea-2028-fer-cinzas', 'Ponto Facultativo — Carnaval', 'academico', 'feriado', 'uea_oficial', '2028-03-01', '2028-03-01', NULL, '', 'equipe', 'Ponto Facultativo de Carnaval — Calendário Acadêmico UEA 2028/1 (consta no PDF na seção de março/2028).')
ON CONFLICT (id) DO UPDATE SET
  titulo = EXCLUDED.titulo,
  tipo = EXCLUDED.tipo,
  categoria = EXCLUDED.categoria,
  origem = EXCLUDED.origem,
  inicio = EXCLUDED.inicio,
  fim = EXCLUDED.fim,
  setor_id = EXCLUDED.setor_id,
  subsetor = EXCLUDED.subsetor,
  visibilidade = EXCLUDED.visibilidade,
  descricao = EXCLUDED.descricao,
  atualizado_em = NOW();
