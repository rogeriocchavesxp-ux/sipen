-- ============================================================
-- Fix: remover registro duplicado de coordenador na Associação Hebron
-- Criado pelo bug anterior que salvava na pessoa errada
-- Data: 2026-12-28
-- ============================================================

-- Patricia Regina Alonso está registrada duas vezes no top-level da Hebron:
-- como 'presidente' (correto) e como 'coordenador' (criado incorretamente)
-- Este script remove o registro espúrio de coordenador.

DELETE FROM nomeados
WHERE id = '5cac5b54-e1a5-4911-bc95-7ba507b26269';

-- Verificação
SELECT nome, nivel, suborgao
FROM nomeados
WHERE orgao = 'Associação Hebron' AND suborgao IS NULL AND ano = 2027
ORDER BY nivel;
