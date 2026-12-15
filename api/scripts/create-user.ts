import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "../src/db/pool";

async function main() {
  const [email, password] = process.argv.slice(2);

  if (!email || !password) {
    console.error("Uso: npm run user:create -- email@exemplo.com senha");
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);

  await pool.query(
    `INSERT INTO users (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [email.toLowerCase(), hash]
  );

  console.log(`Usuário ${email} criado/atualizado.`);
  await pool.end();
}

main();