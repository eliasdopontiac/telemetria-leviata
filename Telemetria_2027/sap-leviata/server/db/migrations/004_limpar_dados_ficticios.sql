ALTER TABLE membros ALTER COLUMN email DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_membros_email_lower
  ON membros (LOWER(email))
  WHERE email IS NOT NULL;

-- Remover membros 100% fictícios vindos do protótipo antigo
DELETE FROM membros
WHERE id IN ('usr-capitao', 'usr-gestao-fin')
  AND senha_hash IS NULL
  AND (email LIKE '%@leviata.uea.edu.br' OR email LIKE '%@example.invalid');

-- Limpar e-mails fictícios dos membros reais ainda sem senha definida
UPDATE membros
SET email = NULL,
    atualizado_em = NOW()
WHERE senha_hash IS NULL
  AND (email LIKE '%@example.invalid' OR email LIKE '%@leviata.uea.edu.br');

-- Limpar datas de nascimento fictícias dos membros reais de Mecânica Naval
UPDATE membros
SET data_nascimento = NULL,
    atualizado_em = NOW()
WHERE id IN (
  'usr-nav-felipe',
  'usr-nav-anandrea',
  'usr-nav-emanuelle',
  'usr-nav-francoar',
  'usr-nav-geovanna',
  'usr-nav-paulo'
)
  AND data_nascimento IN (
    DATE '2002-03-11',
    DATE '2003-05-14',
    DATE '2004-02-09',
    DATE '2003-03-22',
    DATE '2003-01-27',
    DATE '2002-04-18'
  );
