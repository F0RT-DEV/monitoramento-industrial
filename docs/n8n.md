# n8n - automação de alertas

O n8n recebe cada leitura gravada pela API, compara com as regras ativas no
PostgreSQL e, quando o limite é violado, cria o alerta na API e envia a
notificação no Telegram. Há uma janela de 5 minutos por regra para evitar
alertas repetidos.

## Fluxo

`Webhook (POST /webhook/readings)` → `Postgres (buscar regras violadas)` →
`Code (montar alerta)` → `HTTP Request (POST /alerts na API)` → `Telegram`.

Arquivo do workflow: `n8n/workflow-receber-leituras.json`.

## Como subir o n8n

### Com Docker Compose (recomendado)

O serviço `n8n` já faz parte do `docker-compose.yml`, com o volume `n8n_data`
guardando a conta, as credenciais e o workflow:

```bash
docker compose up -d
```

Acesse http://localhost:5678 e crie a conta local de dono (primeiro acesso).
Ela fica só no seu volume e não tem relação com o usuário do painel.

### Isolado, com `docker run`

Útil se você roda a API na sua máquina (`npm run dev`) e só quer o n8n em Docker:

```bash
docker volume create n8n_data

docker run -d --name n8n --restart unless-stopped \
  -p 5678:5678 \
  -e GENERIC_TIMEZONE=America/Sao_Paulo \
  -e TZ=America/Sao_Paulo \
  -e N8N_SECURE_COOKIE=false \
  -v n8n_data:/home/node/.n8n \
  docker.n8n.io/n8nio/n8n
```

Comandos úteis: `docker stop n8n`, `docker start n8n` (mantém os dados) e
`docker logs -f n8n`.

## Como importar o workflow

1. No n8n, crie um workflow em branco → menu **⋯** → **Import from File**.
2. Selecione `n8n/workflow-receber-leituras.json`.
3. Crie as credenciais e ligue cada uma ao seu nó (o export não inclui segredos):

   | Credencial | Campos |
   |---|---|
   | **Postgres** | Database `monitoramento`, User `postgres`, senha do banco, Port `5432`, SSL desativado. **Host:** `db` com o Compose; `host.docker.internal` com o n8n isolado. |
   | **Header Auth** (nó "Criar alerta na API") | Name `X-API-Key`, Value igual à `SERVICE_API_KEY` do `.env` usado pela API. |
   | **Telegram** | Token do bot (criado com o @BotFather). No nó "Notificação", confira o Chat ID. |

4. Confira as URLs, que dependem de onde a API e o n8n estão rodando:
   - nó **Webhook**: path `readings`, método `POST`, responder imediatamente.
   - nó **Criar alerta na API**: `http://api:3000/alerts` com o Compose (mesma
     rede Docker). Com o n8n isolado e a API na sua máquina, use
     `http://host.docker.internal:3000/alerts`.
5. Clique em **Publish**. A URL de produção do webhook só responde depois de
   publicado.

## Variável na API

A API chama o webhook do n8n depois de gravar cada leitura (`POST /readings`).
O endereço vem de `N8N_WEBHOOK_URL`:

- **Compose:** já definida no `docker-compose.yml` como
  `http://n8n:5678/webhook/readings`.
- **API local** (`api/.env`): `N8N_WEBHOOK_URL=http://localhost:5678/webhook/readings`.

Se a variável não existir, a integração fica desligada.

## Teste rápido

Com API, n8n e banco rodando, e a chave de serviço do `.env` da raiz (Compose):

```bash
KEY=$(grep '^SERVICE_API_KEY=' .env | cut -d= -f2 | tr -d '\r')

# leitura que viola (temperatura > 75 e > 90) → cria 2 alertas e notifica
curl -X POST http://localhost:3000/readings \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $KEY" \
  -d '{"sensorId":1,"value":95.5}'

# leitura normal → não cria alerta
curl -X POST http://localhost:3000/readings \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $KEY" \
  -d '{"sensorId":1,"value":60}'
```

Confira em **Executions** no n8n e na lista de alertas do painel.

## Observações

- A janela anti-repetição é de 5 minutos por regra (`NOT EXISTS` no nó Postgres).
- O banco também bloqueia duplicado exato por `(rule_id, reading_id)`.
- Como a API exige autenticação, o nó **Criar alerta na API** envia o header
  `X-API-Key` com o valor de `SERVICE_API_KEY`, por uma credencial Header Auth.
  Nunca digite a chave direto no nó: ela iria junto no export do workflow.
  Antes de commitar um export novo, confira que a chave não está nele:
  `grep -c "<primeiros 8 caracteres da chave>" n8n/workflow-receber-leituras.json`
  deve retornar `0`.
- O simulador usa a mesma chave (`API_KEY`).

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| Nenhuma execução aparece | o workflow não foi publicado |
| "Criar alerta na API" com erro 401 | a chave da credencial Header Auth é diferente da `SERVICE_API_KEY` da API |
| "Criar alerta na API" com erro de conexão | URL errada para o seu cenário (`api` no Compose, `host.docker.internal` com a API na máquina) |
| "Buscar regras violadas" sem conexão | host do Postgres errado na credencial (`db` no Compose) |