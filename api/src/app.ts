import express from "express";
import cors from "cors";
import type { RequestHandler } from "express";
import { healthRouter } from "./routes/health";
import { readingsRouter } from "./routes/readings";
import { machinesRouter } from "./routes/machines";
import { alertsRouter } from "./routes/alerts";
import { authRouter } from "./routes/auth";
import { requireAuth } from "./middleware/auth";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";

export function createApp() {
  const app = express();

  app.use(
  cors({
    origin: (process.env.CORS_ORIGIN ?? "http://localhost:5173")
      .split(",")
      .map((o) => o.trim()),
  }) as unknown as RequestHandler,
);
  app.use(express.json());

  // Rotas públicas
  app.use("/health", healthRouter);
  app.use("/auth", authRouter);

  // Rotas protegidas
  app.use(requireAuth);
  app.use("/readings", readingsRouter);
  app.use("/machines", machinesRouter);
  app.use("/alerts", alertsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}