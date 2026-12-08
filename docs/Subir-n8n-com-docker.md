Subir o n8n com Docker

1) Criar volume:

docker volume create n8n_data

2) Subir o container:

docker run -d --name n8n --restart unless-stopped \
  -p 5678:5678 \
  -e GENERIC_TIMEZONE=America/Sao_Paulo \
  -e TZ=America/Sao_Paulo \
  -e N8N_SECURE_COOKIE=false \
  -v n8n_data:/home/node/.n8n \
  docker.n8n.io/n8nio/n8n

3) Comandos úteis:

docker stop n8n      # parar
docker start n8n     # subir de novo (mantém os dados)
docker logs -f n8n   # acompanhar logs