-- Portal Leviatã — Autenticação própria (e-mail + senha + convite) e role RLS sem BYPASSRLS

ALTER TABLE membros
  ADD COLUMN IF NOT EXISTS senha_hash TEXT,
  ADD COLUMN IF NOT EXISTS precisa_trocar_senha BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS convite_token_hash TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS convite_expira_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS tentativas_falhas INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bloqueado_ate TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ultimo_login_em TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_membros_convite_hash
  ON membros(convite_token_hash)
  WHERE convite_token_hash IS NOT NULL;

-- Cria role sem BYPASSRLS para que o PostgreSQL aplique as políticas de RLS nas requisições autenticadas.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'portal_app') THEN
    CREATE ROLE portal_app NOLOGIN NOBYPASSRLS;
  END IF;

  EXECUTE format('GRANT portal_app TO %I', current_user);
  GRANT USAGE ON SCHEMA public TO portal_app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO portal_app;
  GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO portal_app;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO portal_app;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO portal_app;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Sem privilégio CREATEROLE para criar/atribuir portal_app neste banco.';
END
$$;
