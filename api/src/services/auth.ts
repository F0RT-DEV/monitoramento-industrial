import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db/pool";

const TOKEN_TTL_SECONDS = 60 * 60; // 1 hora

// Hash falso para gastar o mesmo tempo quando o e-mail não existe
const DUMMY_HASH = bcrypt.hashSync("senha-falsa", 10);

interface UserRow {
  id: number;
  email: string;
  passwordHash: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET ausente ou curto demais (mínimo 32 caracteres)");
  }
  return secret;
}

export async function authenticate(email: string, password: string) {
  const result = await pool.query<UserRow>(
    `SELECT id, email, password_hash AS "passwordHash" FROM users WHERE email = $1`,
    [email.toLowerCase()]
  );

  const user = result.rows[0];
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !valid) {
    return null;
  }

  const token = jwt.sign({ sub: String(user.id), email: user.email }, getJwtSecret(), {
    expiresIn: TOKEN_TTL_SECONDS,
  });

  return {
    token,
    expiresIn: TOKEN_TTL_SECONDS,
    user: { id: user.id, email: user.email },
  };
}