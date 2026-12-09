import { Router } from "express";
import { z } from "zod";
import { acknowledgeAlert, createAlert, listAlerts } from "../services/alerts";
import { AppError, parseOrThrow } from "../utils/errors";

export const alertsRouter = Router();

const listAlertsSchema = z.object({
  status: z
    .enum(["open", "acknowledged"], {
      error: "status deve ser 'open' ou 'acknowledged'",
    })
    .optional(),
  limit: z.coerce
    .number({ error: "limit deve ser um número" })
    .int("limit deve ser um número inteiro")
    .min(1, "limit deve ser no mínimo 1")
    .max(1000, "limit deve ser no máximo 1000")
    .default(100),
});

alertsRouter.get("/", async (req, res) => {
  const { status, limit } = parseOrThrow(listAlertsSchema, req.query);

  const alerts = await listAlerts(status, limit);
  res.json({ count: alerts.length, data: alerts });
});


const createAlertSchema = z.object(
  {
    ruleId: z
      .number({ error: "ruleId deve ser um número" })
      .int("ruleId deve ser um número inteiro")
      .positive("ruleId deve ser maior que zero"),
    readingId: z
      .number({ error: "readingId deve ser um número" })
      .int("readingId deve ser um número inteiro")
      .positive("readingId deve ser maior que zero"),
    message: z
      .string({ error: "message deve ser um texto" })
      .trim()
      .min(1, "message não pode ser vazio")
      .max(500, "message deve ter no máximo 500 caracteres"),
  },
  { error: "O corpo da requisição deve ser um JSON com ruleId, readingId e message" }
);

alertsRouter.post("/", async (req, res) => {
  const data = parseOrThrow(createAlertSchema, req.body);

  try {
    const alert = await createAlert(data);
    res.status(201).json(alert);
  } catch (error) {
    const code = (error as { code?: string }).code;

    if (code === "23503") {
      throw new AppError(404, "RULE_OR_READING_NOT_FOUND", "Regra ou leitura informada não existe");
    }

    if (code === "23505") {
      throw new AppError(409, "ALERT_ALREADY_EXISTS", "Já existe alerta para esta regra e leitura");
    }

    throw error;
  }
});


const idParamSchema = z.object({
  id: z.coerce
    .number({ error: "id deve ser um número" })
    .int("id deve ser um número inteiro")
    .positive("id deve ser maior que zero"),
});

alertsRouter.patch("/:id/ack", async (req, res) => {
  const { id } = parseOrThrow(idParamSchema, req.params);

  const alert = await acknowledgeAlert(id);

  if (!alert) {
    throw new AppError(404, "ALERT_NOT_FOUND", `Alerta ${id} não existe`);
  }

  res.json(alert);
});