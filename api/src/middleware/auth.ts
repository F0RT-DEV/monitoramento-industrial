import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "../utils/errors";

export interface AuthUser {
  id: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function extractBearerToken(header: string | undefined) {
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token || null;
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = extractBearerToken(req.header("authorization"));
  const serviceKey = process.env.SERVICE_API_KEY;
  const apiKey = req.header("x-api-key");

  // Integrações máquina-a-máquina (simulador / n8n) usam chave de serviço.
  if (serviceKey && (token === serviceKey || apiKey === serviceKey)) {
    return next();
  }

  if (!token) {
    throw new AppError(401, "UNAUTHORIZED", "Autenticação necessária");
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET não configurado");
  }

  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] }) as jwt.JwtPayload;
    req.user = {
      id: String(payload.sub ?? ""),
      email: String(payload.email ?? ""),
    };
    next();
  } catch {
    throw new AppError(401, "INVALID_TOKEN", "Token inválido ou expirado");
  }
};