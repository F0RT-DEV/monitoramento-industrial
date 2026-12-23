-- ============================================================
-- Usuário administrador de DESENVOLVIMENTO LOCAL.
--   e-mail: admin@monitoramento.local
--   senha:  admin123
-- Serve só para subir o projeto na sua máquina com docker compose.
-- NÃO use em nenhum ambiente exposto: crie um usuário próprio com
--   npm run user:create -- email senha
-- ============================================================
INSERT INTO users (email, password_hash)
VALUES (
  'admin@monitoramento.local',
  '$2b$10$nYdD4//7E41jFWhPnmX7D.5ouac2xbn1e673co04dl/1/jiM.l73W'
)
ON CONFLICT (email) DO NOTHING;