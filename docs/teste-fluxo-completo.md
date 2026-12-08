# Teste do fluxo completo (tarefa 5.12)

Data: 08/12/2026
Duração da rodada do simulador: ~10 min (CICLOS=300, INTERVALO=2)

## Como rodei
- Banco: container 'usename' (PostgreSQL) com `01_schema.sql` + `02_seed.sql`.
- API: `npm run dev` em `api/`.
- Painel: `npm run dev` em `dashboard/`.
- Simulador: `CICLOS=300 INTERVALO=2 python main.py` em `simulator/` (venv ativo).

## Checklist
- [x] Lista de máquinas carrega e atualiza sozinha (polling).
- [x] Detalhe mostra sensores, limites e gráfico.
- [x] Seletor de período troca a janela do gráfico.
- [x] Gráfico/valor atualizam com o simulador rodando.
- [x] Filtro de alertas (abertos/reconhecidos/todos) funciona.
- [x] Reconhecer alerta remove de "Abertos" e atualiza o nível da máquina.
- [x] Erro de API indisponível exibido corretamente (teste de primeira carga).
- [x] Layout ok em 390px (sem scroll horizontal).

## Evidência (banco)
saída das consultas de leituras recentes: 

sensor_id | value |            read_at            
-----------+-------+-------------------------------
         6 |  2.98 | 2026-12-08 21:44:30.914369+00
         5 | 61.51 | 2026-12-08 21:44:30.89778+00
         2 |  7.72 | 2026-12-08 21:44:30.86386+00
         1 | 61.66 | 2026-12-08 21:44:30.849279+00
         4 |  3.08 | 2026-12-08 21:44:30.838143+00
         3 | 57.19 | 2026-12-08 21:44:30.822643+00
         6 |   3.3 | 2026-12-08 21:44:28.80076+00
         5 | 60.94 | 2026-12-08 21:44:28.784482+00
         2 |  2.45 | 2026-12-08 21:44:28.77638+00
         1 | 60.19 | 2026-12-08 21:44:28.767518+00
(10 rows)

saída das consultas decontagem por sensor:

 sensor_id | leituras |            ultima             
-----------+----------+-------------------------------
         1 |      349 | 2026-12-08 21:44:30.849279+00
         2 |      349 | 2026-12-08 21:44:30.86386+00
         3 |      349 | 2026-12-08 21:44:30.822643+00
         4 |      349 | 2026-12-08 21:44:30.838143+00
         5 |      349 | 2026-12-08 21:44:30.89778+00
         6 |      349 | 2026-12-08 21:44:30.914369+00
(6 rows)

## Observações
- Alertas novos não são gerados automaticamente ainda (depende da etapa 6 / n8n). O teste de alerta usou os alertas do seed.
- Para a rodada ficar contínua, usei `status_maquina.probabilidade` 0.0 no config local (não comitado) / ou aceitei pausas.