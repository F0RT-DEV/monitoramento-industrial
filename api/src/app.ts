import express from "express";
import cors from "cors";
import type { RequestHandler } from "express";
import { healthRouter } from "./routes/health";
import { readingsRouter } from "./routes/readings";
import { machinesRouter } from "./routes/machines";
import { alertsRouter } from "./routes/alerts";
import { errorHandler, notFoundHandler } from "./middleware/error-handler";
import { authRouter } from "./routes/auth";

export function createApp() {
  const app = express();

  app.use(cors({ origin: process.env.CORS_ORIGIN ?? "http://localhost:5173" }) as unknown as RequestHandler);
  app.use(express.json());
  app.use("/health", healthRouter);
  app.use("/readings", readingsRouter);
  app.use("/machines", machinesRouter);
  app.use("/alerts", alertsRouter);
  app.use("/auth", authRouter); 
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}