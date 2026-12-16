import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const { queryMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
}));

vi.mock("./db/pool", () => ({
  pool: { query: queryMock },
}));

import { createApp } from "./app";

const app = createApp();
const SERVICE_KEY = "test-service-key";
const auth = { "X-API-Key": SERVICE_KEY };

beforeAll(() => {
  process.env.SERVICE_API_KEY = SERVICE_KEY;
});

beforeEach(() => {
  queryMock.mockReset();
  delete process.env.N8N_WEBHOOK_URL;
});

describe("GET /health", () => {
  it("retorna ok quando o banco responde (rota pública)", async () => {
    queryMock.mockResolvedValueOnce({ rows: [] });

    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", database: "up" });
  });

  it("retorna 503 quando o banco falha", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    queryMock.mockRejectedValueOnce(new Error("db down"));

    const response = await request(app).get("/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: "error", database: "down" });
    consoleSpy.mockRestore();
  });
});

describe("auth middleware", () => {
  it("bloqueia rota protegida sem credencial", async () => {
    const response = await request(app).get("/machines");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHORIZED");
    expect(queryMock).not.toHaveBeenCalled();
  });

  it("bloqueia com token inválido", async () => {
    process.env.JWT_SECRET = "segredo-teste";
    const response = await request(app)
      .get("/machines")
      .set("Authorization", "Bearer token-invalido");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_TOKEN");
  });
});

describe("POST /readings", () => {
  it("cria uma leitura válida", async () => {
    const reading = {
      id: 10,
      sensorId: 1,
      value: 72.5,
      readAt: "2026-12-14T10:00:00.000Z",
    };
    queryMock.mockResolvedValueOnce({ rows: [reading] });

    const response = await request(app).post("/readings").set(auth).send({ sensorId: 1, value: 72.5 });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ id: 10, sensorId: 1, value: 72.5 });
    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  it("retorna 400 quando o body é inválido", async () => {
    const response = await request(app).post("/readings").set(auth).send({ sensorId: 1, value: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(queryMock).not.toHaveBeenCalled();
  });

  it("retorna 404 quando o sensor não existe", async () => {
    queryMock.mockRejectedValueOnce({ code: "23503" });

    const response = await request(app).post("/readings").set(auth).send({ sensorId: 999, value: 10 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("SENSOR_NOT_FOUND");
  });
});

describe("GET /readings", () => {
  it("retorna 400 quando sensorId não é informado", async () => {
    const response = await request(app).get("/readings").set(auth);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("lista leituras de um sensor existente", async () => {
    queryMock
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ "?column?": 1 }] }) // sensor existe
      .mockResolvedValueOnce({
        rowCount: 2,
        rows: [
          { id: 2, sensorId: 1, value: 90, readAt: "2026-12-14T10:00:00.000Z" },
          { id: 1, sensorId: 1, value: 80, readAt: "2026-12-14T09:00:00.000Z" },
        ],
      }); // leituras

    const response = await request(app).get("/readings?sensorId=1&limit=2").set(auth);

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(2);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0]).toMatchObject({ sensorId: 1, value: 90 });
  });
});

describe("GET /machines", () => {
  it("lista máquinas com o nível calculado", async () => {
    queryMock
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            name: "Prensa Hidráulica 01",
            sector: "Usinagem",
            operationalStatus: "running",
            createdAt: "2026-10-01T00:00:00.000Z",
          },
        ],
      }) // machines
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            machineId: 1,
            type: "temperature",
            unit: "°C",
            lastValue: 75.5,
            lastReadAt: "2026-12-14T10:00:00.000Z",
          },
        ],
      }) // sensors
      .mockResolvedValueOnce({
        rows: [{ machineId: 1, openAlerts: 2, hasCritical: true }],
      }); // resumo de alertas

    const response = await request(app).get("/machines").set(auth);

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.data[0]).toMatchObject({
      id: 1,
      name: "Prensa Hidráulica 01",
      alertLevel: "critical",
      openAlerts: 2,
    });
    expect(response.body.data[0].sensors[0].lastReading).toMatchObject({ value: 75.5 });
  });
});

describe("GET /alerts", () => {
  it("lista alertas", async () => {
    queryMock.mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          message: "Alerta [WARNING]: temperature > 75 (valor 80 °C)",
          createdAt: "2026-12-14T10:00:00.000Z",
          acknowledgedAt: null,
          ruleId: 1,
          severity: "warning",
          operator: ">",
          threshold: 75,
          sensorId: 1,
          sensorType: "temperature",
          unit: "°C",
          machineId: 1,
          machineName: "Prensa Hidráulica 01",
          readingId: 10,
          readingValue: 80,
          readingAt: "2026-12-14T10:00:00.000Z",
        },
      ],
    });

    const response = await request(app).get("/alerts?status=open").set(auth);

    expect(response.status).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.data[0]).toMatchObject({
      status: "open",
      severity: "warning",
      machine: { name: "Prensa Hidráulica 01" },
    });
  });
});

describe("PATCH /alerts/:id/ack", () => {
  it("retorna 404 quando o alerta não existe", async () => {
    queryMock.mockResolvedValueOnce({ rowCount: 0, rows: [] });

    const response = await request(app).patch("/alerts/999/ack").set(auth);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("ALERT_NOT_FOUND");
  });
});

describe("POST /alerts", () => {
  const body = {
    ruleId: 1,
    readingId: 1,
    message: "Alerta [WARNING]: temperature > 75 (valor 80 °C)",
  };

  it("retorna 422 quando a regra não pertence ao sensor da leitura", async () => {
    queryMock.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ ruleSensorId: 4, readingSensorId: 1 }],
    });

    const response = await request(app).post("/alerts").set(auth).send(body);

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("RULE_READING_MISMATCH");
    expect(queryMock).toHaveBeenCalledTimes(1);
  });

  it("retorna 404 quando a regra ou a leitura não existe", async () => {
    queryMock.mockResolvedValueOnce({ rowCount: 0, rows: [] });

    const response = await request(app).post("/alerts").set(auth).send(body);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("RULE_OR_READING_NOT_FOUND");
  });

  it("retorna 409 quando o alerta já existe para a regra e leitura", async () => {
    queryMock
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ ruleSensorId: 1, readingSensorId: 1 }],
      }) // checagem do par
      .mockRejectedValueOnce({ code: "23505" }); // INSERT duplicado

    const response = await request(app).post("/alerts").set(auth).send(body);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("ALERT_ALREADY_EXISTS");
  });
});

describe("rota inexistente", () => {
  it("retorna 404 padronizado (com autenticação)", async () => {
    const response = await request(app).get("/nao-existe").set(auth);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("ROUTE_NOT_FOUND");
  });
});