-- ============================================================
-- Migração: Mover Mídias, Projeção e Artes e Transmissão
-- para serem sub-áreas de "Ministério de Comunicação"
-- Data: 2026-12-28
-- ============================================================

UPDATE nomeados
SET orgao = 'Ministério de Comunicação', suborgao = 'Mídias'
WHERE orgao = 'Mídias' AND suborgao IS NULL;

UPDATE nomeados
SET orgao = 'Ministério de Comunicação', suborgao = 'Projeção e Artes'
WHERE orgao = 'Projeção e Artes' AND suborgao IS NULL;

UPDATE nomeados
SET orgao = 'Ministério de Comunicação', suborgao = 'Transmissão'
WHERE orgao = 'Transmissão' AND suborgao IS NULL;

-- Desativar como ministerios independentes
UPDATE ministerios
SET ativo = false
WHERE nome IN ('Mídias', 'Projeção e Artes', 'Transmissão');

-- Verificação
SELECT orgao, suborgao, nome, nivel
FROM nomeados
WHERE orgao = 'Ministério de Comunicação'
ORDER BY suborgao NULLS FIRST, nivel, nome;
