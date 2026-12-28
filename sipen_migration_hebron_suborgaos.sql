-- ============================================================
-- Migração: Mover departamentos internos do Hebron
-- para serem sub-áreas de "Associação Hebron"
-- Data: 2026-12-28
-- ============================================================
--
-- Acupuntura, Assistência Médica, Cabeleireiro,
-- Casa de Recuperação, Fisioterapia, Nutrição,
-- Orientação Jurídica, P.A.C.A, Projeto Esperança, Reviver
-- são departamentos internos da Associação Hebron.
-- Devem aparecer como suborgao dentro de "Associação Hebron",
-- não como ministerios independentes.
-- ============================================================

-- 1. Mover registros de nomeados: orgao → "Associação Hebron", suborgao → nome do dept
UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'Acupuntura'
WHERE orgao = 'Acupuntura';

UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'Assistência Médica'
WHERE orgao = 'Assistência Médica';

UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'Cabeleireiro'
WHERE orgao = 'Cabeleireiro';

UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'Casa de Recuperação'
WHERE orgao = 'Casa de Recuperação';

UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'Fisioterapia'
WHERE orgao = 'Fisioterapia';

UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'Nutrição'
WHERE orgao = 'Nutrição';

UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'Orientação Jurídica'
WHERE orgao = 'Orientação Jurídica';

UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'P.A.C.A'
WHERE orgao = 'P.A.C.A';

UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'Projeto Esperança'
WHERE orgao = 'Projeto Esperança';

UPDATE nomeados
SET orgao = 'Associação Hebron', suborgao = 'Reviver'
WHERE orgao = 'Reviver';

-- 2. Desativar esses nomes como ministerios independentes
-- (evita que apareçam no formulário "Nova nomeação" como opções avulsas)
UPDATE ministerios
SET ativo = false
WHERE nome IN (
  'Acupuntura',
  'Assistência Médica',
  'Cabeleireiro',
  'Casa de Recuperação',
  'Fisioterapia',
  'Nutrição',
  'Orientação Jurídica',
  'P.A.C.A',
  'Projeto Esperança',
  'Reviver'
);

-- Verificação: conferir resultado
SELECT orgao, suborgao, nome, nivel
FROM nomeados
WHERE orgao = 'Associação Hebron'
ORDER BY suborgao NULLS FIRST, nome;
