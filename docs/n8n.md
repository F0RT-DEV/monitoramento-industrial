# n8n - automação de alertas (Etapa 6)

O n8n recebe cada leitura gravada pela API, compara com as regras ativas no
PostgreSQL e, quando o limite é violado, cria o alerta na API e envia
notificação no Telegram. Há uma janela de 5 minutos por regra para evitar
alertas repetidos.

## Fluxo

`Webhook (POST /webhook/readings)` → `Postgres (buscar regras violadas)` →
`Code (montar alerta)` → `HTTP Request (POST /alerts na API)` → `Telegram`.

Arquivo do workflow: `n8n/workflow-receber-leituras.json`.

## Como subir o n8n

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

Acesse http://localhost:5678 e crie a conta local de dono (primeiro acesso).

## Como importar o workflow

1. No n8n, clique em **Create workflow** → menu **⋯** → **Import from File**.
2. Selecione `n8n/workflow-receber-leituras.json`.
3. Reconfigure as credenciais (o export não inclui os segredos):
   - **Postgres** (`Postgres monitoramento`): Host `host.docker.internal`,
     Database `monitoramento`, User `postgres`, senha do banco, Port `5432`,
     SSL desativado.
   - **Telegram**: token do bot (criado com o @BotFather). No nó Telegram,
     confira o Chat ID.
4. Confira as URLs (dependem de onde API e n8n estão rodando):
   - nó **Webhook**: path `readings`, método `POST`, responder imediatamente.
   - nó **Criar alerta na API**: `http://host.docker.internal:3000/alerts`
     (n8n em Docker + API no host). Se API e n8n estiverem na mesma rede Docker
     (docker-compose), use o nome do serviço, por exemplo `http://api:3000/alerts`.
5. Clique em **Publish** para o workflow responder na URL de produção.

## Variável na API

No `api/.env`, aponte para o webhook de produção do n8n:

```
N8N_WEBHOOK_URL=http://localhost:5678/webhook/readings
```

A API chama essa URL após gravar cada leitura (`POST /readings`). Se a variável
não existir, a integração fica desligada.

## Teste rápido

Com API, n8n e banco rodando:

```bash
# leitura que viola (temperatura > 75 e > 90) → cria 2 alertas e notifica
curl -X POST http://localhost:3000/readings \
  -H "Content-Type: application/json" \
  -d '{"sensorId":1,"value":95.5}'

# leitura normal → não cria alerta
curl -X POST http://localhost:3000/readings \
  -H "Content-Type: application/json" \
  -d '{"sensorId":1,"value":60}'
```

Confira em **Executions** no n8n e em `GET /alerts?status=open`.

## Observações

- A janela anti-repetição é de 5 minutos por regra (`NOT EXISTS` no nó Postgres).
- O banco também bloqueia duplicado exato por `(rule_id, reading_id)`.
- Como a API exige autenticação (Etapa 7), o nó **Criar alerta na API** envia o header `X-API-Key` com o valor de `SERVICE_API_KEY` (mesmo valor configurado na API). O simulador usa a mesma chave (`API_KEY`).