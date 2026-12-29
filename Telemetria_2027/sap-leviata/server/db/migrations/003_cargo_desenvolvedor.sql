-- Portal Leviatã — Adiciona cargo Desenvolvedor com acesso global a todos os setores e sistemas

ALTER TABLE membros DROP CONSTRAINT IF EXISTS membros_cargo_check;
ALTER TABLE membros ADD CONSTRAINT membros_cargo_check
  CHECK (cargo IN ('Membro', 'Líder', 'Gerente', 'Capitão', 'Desenvolvedor'));

DROP POLICY IF EXISTS atividades_select_policy ON atividades;
CREATE POLICY atividades_select_policy ON atividades
  FOR SELECT
  USING (
    current_setting('app.cargo', true) IN ('Capitão', 'Desenvolvedor', 'system')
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
    current_setting('app.cargo', true) IN ('Capitão', 'Desenvolvedor', 'system')
    OR setor_id = current_setting('app.setor_id', true)
    OR EXISTS (
      SELECT 1
      FROM atividade_setores_compartilhados asc_rel
      WHERE asc_rel.atividade_id = atividades.id
        AND asc_rel.setor_id = current_setting('app.setor_id', true)
    )
  )
  WITH CHECK (
    current_setting('app.cargo', true) IN ('Capitão', 'Desenvolvedor', 'system')
    OR setor_id = current_setting('app.setor_id', true)
    OR EXISTS (
      SELECT 1
      FROM atividade_setores_compartilhados asc_rel
      WHERE asc_rel.atividade_id = atividades.id
        AND asc_rel.setor_id = current_setting('app.setor_id', true)
    )
  );
