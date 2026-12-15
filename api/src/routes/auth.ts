import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../services/auth";
import { AppError, parseOrThrow } from "../utils/errors";

export const authRouter = Router();

const loginSchema = z.object(
  {
    email: z.string({ error: "email deve ser um texto" }).trim().email("email inválido"),
    password: z.string({ error: "password deve ser um texto" }).min(1, "password não pode ser vazio"),
  },
  { error: "O corpo da requisição deve ser um JSON com email e password" }
);

authRouter.post("/login", async (req, res) => {
  const { email, password } = parseOrThrow(loginSchema, req.body);

  const session = await authenticate(email, password);

  if (!session) {
    throw new AppError(401, "INVALID_CREDENTIALS", "E-mail ou senha inválidos");
  }

  res.json(session);
});