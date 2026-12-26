# Monitoramento Industrial

Projeto de portfólio: uma plataforma que recebe leituras de sensores de máquinas, guarda tudo em PostgreSQL, avalia limites de operação, dispara alertas pelo Telegram e mostra o estado da planta em um painel web.

Os sensores são **simulados**. Não existe hardware por trás: um script em Python gera temperatura e vibração com ruído e anomalias ocasionais, o que permite exercitar a API, as regras e os alertas de ponta a ponta.

![Painel com a lista de máquinas](docs/img/painel-maquinas.png)

**Vídeo de demonstração (2 min):** 

## Sumário

- [O que ele faz](#o-que-ele-faz)
- [Arquitetura](#arquitetura)
- [Stack](#stack)
- [Como rodar](#como-rodar)
- [Desenvolvimento local](#desenvolvimento-local)
- [Testes](#testes)
- [API](#api)
- [Modelo de dados](#modelo-de-dados)
- [Decisões de projeto](#decisões-de-projeto)
- [Limitações conhecidas](#limitações-conhecidas)
- [Próximos passos](#próximos-passos)
- [Estrutura do repositório](#estrutura-do-repositório)

## O que ele faz

- Recebe leituras de sensores (temperatura e vibração) por uma API REST, validando cada uma antes de gravar.
- Compara cada leitura com regras de limite (`warning` e `critical`) e registra um alerta quando uma regra é violada.
- Envia a notificação para o Telegram, sem repetir o mesmo problema por 5 minutos.
- Mostra no painel as máquinas com seu nível (normal, atenção, crítico), o gráfico de leituras de cada sensor e a lista de alertas, com opção de reconhecê-los.
- Exige login para usar o painel e a API.

## Capturas de tela

| Detalhe da máquina | Alertas |
|---|---|
| ![Detalhe da máquina com gráficos e limites](docs/img/painel-detalhe.png) | ![Lista de alertas com filtro e botão de reconhecer](docs/img/painel-alertas.png) |

| Fluxo no n8n | Notificação no Telegram |
|---|---|
| ![Fluxo do n8n](docs/img/n8n-fluxo.png) | ![Mensagens do bot no Telegram](docs/img/telegram-alerta.png) |


## Arquitetura

```mermaid
flowchart LR
    S[Simulador<br/>Python] -->|POST /readings| A[API<br/>Node + TypeScript]
    A --> D[(PostgreSQL)]
    A -->|webhook| N[n8n]
    N -->|busca regras violadas| D
    N -->|POST /alerts| A
    N -->|mensagem| T[Telegram]
    P[Painel<br/>React] -->|JWT| A
```

O caminho de um alerta:

1. O simulador envia uma leitura para `POST /readings`.
2. A API valida o corpo, grava a leitura e chama o webhook do n8n.
3. O n8n consulta no banco quais regras aquela leitura violou, descartando as que já geraram alerta nos últimos 5 minutos.
4. Para cada regra violada, o n8n chama `POST /alerts` na API e manda a mensagem para o Telegram.
5. O painel, que consulta a API a cada poucos segundos, mostra o alerta novo.

## Stack

| Parte | Tecnologias |
|---|---|
| API | Node.js, TypeScript, Express, Zod, `pg`, bcryptjs, jsonwebtoken |
| Banco | PostgreSQL 16 |
| Painel | React, TypeScript, Vite, Tailwind CSS, React Router |
| Simulador | Python 3, `requests` |
| Automação | n8n (Webhook, Postgres, Code, HTTP Request, Telegram) |
| Testes | Vitest, Supertest |
| Infra | Docker, Docker Compose, Nginx (serve o painel) |

## Como rodar

Tudo sobe com Docker Compose: banco, API, painel, simulador e n8n.

### Pré-requisitos

- Docker com Docker Compose
- Um bot do Telegram (token do BotFather e o seu `chat_id`) para receber os alertas. Sem ele o resto funciona, mas as notificações não saem.

### Passo a passo

**1. Clone e crie o `.env`**

```bash
git clone https://github.com/<usuario>/monitoramento-industrial.git
cd monitoramento-industrial
cp .env.example .env
```

Preencha `JWT_SECRET` e `SERVICE_API_KEY` no `.env` com valores aleatórios de 64 caracteres. Em Linux, macOS ou Git Bash:

```bash
od -An -tx1 -N32 /dev/urandom | tr -d ' \n'
```

(ou `openssl rand -hex 32`, se tiver o OpenSSL). Se você esquecer, o Compose recusa a subida e avisa qual variável falta.

**2. Suba os serviços**

```bash
docker compose up --build -d
docker compose ps
```

Na primeira vez o banco executa os scripts de `sql/` (esquema, dados iniciais, tabela de usuários e um usuário de desenvolvimento). `db` e `api` devem aparecer como `healthy`.

| Serviço | Endereço |
|---|---|
| Painel | http://localhost:8080 |
| API | http://localhost:3000/health |
| n8n | http://localhost:5678 |
| PostgreSQL | localhost:5432 |

**3. Entre no painel**

Acesse http://localhost:8080 com o usuário de desenvolvimento:

- e-mail: `admin@monitoramento.local`
- senha: `admin123`

Esse usuário existe **apenas para uso local**, criado por `sql/04_seed_admin.sql`. Para qualquer outro ambiente, crie o seu com `npm run user:create -- <email> <senha>` dentro de `api/` e apague o seed.

O simulador já está rodando e as leituras aparecem no painel.

**4. Configure o n8n (alertas)**

O fluxo vem versionado, mas as credenciais não (de propósito, para nenhum segredo ir para o Git). Uma vez só, em http://localhost:5678:

1. Crie a conta de dono do n8n (fica só no seu volume local).
2. Importe `n8n/workflow-receber-leituras.json` (menu `⋯` → *Import from file*).
3. Crie as credenciais e ligue cada uma ao seu nó:
   - **Postgres**: host `db`, porta `5432`, banco `monitoramento`, usuário `postgres`, senha `postgres`.
   - **Header Auth** (nó "Criar alerta na API"): nome `X-API-Key`, valor igual a `SERVICE_API_KEY` do seu `.env`.
   - **Telegram**: o token do seu bot. Ajuste o `chat_id` no nó "Notificação".
4. Confira que a URL do nó "Criar alerta na API" é `http://api:3000/alerts`.
5. Clique em **Publish**. A URL de produção do webhook só responde depois de publicado.

Mais detalhes sobre o fluxo em [`docs/n8n.md`](docs/n8n.md).

**5. Veja um alerta**

Espere o simulador gerar uma anomalia (alguns minutos) ou force uma leitura acima do limite:

```bash
curl -X POST http://localhost:3000/readings \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $(grep '^SERVICE_API_KEY=' .env | cut -d= -f2)" \
  -d '{"sensorId": 1, "value": 999}'
```

O alerta aparece no painel e no Telegram, e a execução fica registrada em *Executions* no n8n.

### Comandos úteis

```bash
docker compose logs -f simulator   # acompanhar as leituras sendo enviadas
docker compose down                # parar tudo, mantendo os dados
docker compose down -v             # parar e apagar também banco e n8n
```

Os scripts de `sql/` só rodam na primeira inicialização do volume. Para recriar o banco do zero, use `down -v`.

### Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `required variable JWT_SECRET is missing` | `.env` ausente ou com a variável vazia, na raiz do projeto |
| Porta 3000, 5432 ou 8080 em uso | outra API, banco ou painel local rodando; pare-os |
| Login no painel falha com erro de CORS | `CORS_ORIGIN` no `.env` não inclui o endereço onde o painel abre |
| `Criar alerta na API` com erro 401 | a chave da credencial Header Auth é diferente da `SERVICE_API_KEY` do `.env` |
| Nenhuma execução aparece no n8n | workflow não foi publicado |

## Desenvolvimento local

Para mexer no código sem reconstruir imagens, suba só o que for infraestrutura e rode o resto na sua máquina (Node 24 e Python 3.12):

```bash
docker compose up -d db          # banco com os scripts de sql/

cd api
cp .env.example .env             # ajuste DATABASE_URL, JWT_SECRET, SERVICE_API_KEY, N8N_WEBHOOK_URL
npm install
npm run dev                      # http://localhost:3000

cd ../dashboard
npm install
npm run dev                      # http://localhost:5173

cd ../simulator
python -m venv .venv
source .venv/bin/activate        # no Git Bash do Windows: source .venv/Scripts/activate
pip install -r requirements.txt
export API_KEY=<mesmo valor de SERVICE_API_KEY da API>
python main.py
```

Variáveis da API: `PORT`, `DATABASE_URL`, `JWT_SECRET` (mínimo de 32 caracteres), `SERVICE_API_KEY`, `N8N_WEBHOOK_URL` e `CORS_ORIGIN` (uma ou mais origens separadas por vírgula).

Variáveis do simulador: `API_URL`, `API_KEY`, `INTERVALO`, `CICLOS` (0 = infinito), `NUM_MAQUINAS` e `TENTATIVAS`. Os perfis dos sensores, a chance de anomalia e as mudanças de status das máquinas ficam em `simulator/config.json`.

Se o n8n estiver no Docker e a API no seu computador, o nó "Criar alerta na API" precisa apontar para `http://host.docker.internal:3000/alerts` em vez de `http://api:3000/alerts`.

## Testes

```bash
cd api
npm test
```

Os testes cobrem o cálculo do nível de alerta de uma máquina e os endpoints principais (validação, erros e autenticação), com Supertest e o banco substituído por um mock. Não há teste de integração com um PostgreSQL de verdade.

## API

Rotas protegidas aceitam um JWT (`Authorization: Bearer <token>`, obtido em `/auth/login`) ou, para uso de máquina a máquina, a chave de serviço no header `X-API-Key`. Os erros seguem sempre o formato:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [] } }
```

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | Verifica se a API está de pé (pública) |
| POST | `/auth/login` | Troca e-mail e senha por um JWT de 1 hora (pública) |
| POST | `/readings` | Grava uma leitura |
| GET | `/readings` | Lista leituras, com filtro por sensor e período |
| GET | `/machines` | Lista as máquinas com o nível de alerta |
| GET | `/machines/:id` | Detalhe da máquina e seus sensores |
| PATCH | `/machines/:id/status` | Altera o status operacional |
| GET | `/alerts` | Lista alertas |
| POST | `/alerts` | Cria um alerta (usado pelo n8n) |
| PATCH | `/alerts/:id/ack` | Reconhece um alerta |

Exemplos de chamadas em [`api/api.http`](api/api.http).

## Modelo de dados

`machines` tem vários `sensors`; cada sensor recebe `readings` e tem `rules` (limite, operador e severidade); quando uma leitura viola uma regra, nasce um `alert`. A tabela `users` guarda os logins.

Duas restrições que importam: `UNIQUE (rule_id, reading_id)` em `alerts` impede alerta duplicado para a mesma leitura, e o índice parcial de alertas abertos acelera a consulta que o painel faz com mais frequência. Os scripts estão em [`sql/`](sql/).

## Decisões de projeto

**A regra de limite fica no n8n, não na API.** Quis separar o que é dado do que é reação: a API só valida, grava e serve; o n8n decide se uma leitura viola uma regra e o que fazer a respeito. A comparação é feita em SQL, no próprio fluxo. Na prática isso permite mudar a notificação sem tocar no código da API.

**Validação na entrada.** Todo corpo de requisição passa por um schema Zod antes de chegar ao banco. Os erros usam um formato único, e os erros internos nunca devolvem detalhes ao cliente.

**Janela de 5 minutos por regra.** Uma anomalia dura vários ciclos, e sem controle o Telegram receberia uma mensagem por leitura. A janela é uma consulta `NOT EXISTS` no próprio SQL do fluxo. A restrição única do banco e o erro 409 da API ficam como segunda barreira.

**`POST /alerts` confere a coerência da regra com a leitura.** Se a regra pertence a outro sensor, a API responde 422. Descobri a necessidade quando um teste manual gravou um alerta de um sensor para a leitura de outro.

**Dois tipos de credencial.** Pessoas usam login (e-mail e senha com bcrypt, JWT de 1 hora). O simulador e o n8n usam uma chave de serviço, porque não faz sentido eles passarem por login. O fluxo do n8n exportado não contém a chave: ela entra por uma credencial Header Auth.

**Polling em vez de WebSocket.** O painel consulta a API a cada poucos segundos. Para o volume deste projeto é suficiente, e muito mais simples de manter.

**Telegram em vez de e-mail.** É gratuito, leva minutos para configurar e entrega em segundos.

**O Compose vem com um usuário de desenvolvimento.** Para `docker compose up` funcionar sem passos manuais, o banco já nasce com um usuário de testes. Está documentado como exclusivo de uso local.

## Limitações conhecidas

- **Dados simulados.** Sem sensores reais e sem protocolos industriais como MQTT ou OPC UA.
- **Token no `localStorage`.** O painel guarda o JWT ali por simplicidade, o que o deixa exposto a XSS. O caminho mais seguro seria um cookie `HttpOnly` com proteção contra CSRF.
- **A chave de serviço dá acesso a tudo.** Simulador e n8n usam a mesma chave, que abre todas as rotas. O ideal seriam chaves separadas e com permissões mínimas (por exemplo, o simulador só em `POST /readings`).
- **A regra existe em dois lugares.** A que vale em produção é a consulta SQL do n8n; `isThresholdViolated`, em TypeScript, é uma cópia usada só nos testes. Se uma mudar, a outra precisa acompanhar.
- **Sem refresh token.** Depois de 1 hora é preciso entrar de novo. Há também um único tipo de usuário, sem papéis.
- **O n8n é configurado à mão** na primeira vez (importar o fluxo e criar credenciais), porque credenciais não são versionadas.
- **Sem deploy em nuvem** nem CI. Os testes rodam localmente.

## Próximos passos

- Cookie `HttpOnly` com CSRF para o login do painel.
- Chaves de serviço separadas por função.
- GitHub Actions rodando os testes a cada push.
- Teste de integração com um PostgreSQL de verdade.
- Resumo dos alertas com IA, como recurso opcional.
- Entrada de dados por MQTT.

## Estrutura do repositório

```
├── api/           # API Node + TypeScript (Dockerfile e testes)
├── dashboard/     # Painel React (Dockerfile + Nginx)
├── simulator/     # Simulador Python (Dockerfile e config.json)
├── sql/           # Esquema, dados iniciais, usuários e consultas de estudo
├── n8n/           # Fluxo exportado, sem credenciais
├── docs/          # Documentação do n8n e imagens do README
├── .env.example
├── .gitignore
├── docker-compose.yml
├── LICENSE
└── README.md
```

## Autor

Douglas Ferreira Borges, estudante de Ciência da Computação na FAESA (Vitória, ES).
<!-- TODO: links do LinkedIn e do GitHub -->

## Licença

Distribuído sob a licença MIT. Veja o arquivo [LICENSE](LICENSE).