import "dotenv/config";
import { createApp } from "./app";
import { checkConnection } from "./db/pool";

const app = createApp();
const port = Number(process.env.PORT) || 3000;

async function start() {
  try {
    await checkConnection();
  } catch (error) {
    console.error("Não foi possível conectar ao banco:", (error as Error).message);
    process.exit(1);
  }

  app.listen(port, () => {
    console.log(`API rodando em http://localhost:${port}`);
  });
}

start();