import { describe, expect, it } from "vitest";
import { getMachineAlertLevel, isThresholdViolated } from "./alert-rules";

describe("isThresholdViolated", () => {
  it("viola quando o valor fica acima do limite (operador >)", () => {
    expect(isThresholdViolated(75.1, ">", 75)).toBe(true);
    expect(isThresholdViolated(95.5, ">", 90)).toBe(true);
  });

  it("não viola quando o valor é igual ou abaixo do limite (operador >)", () => {
    expect(isThresholdViolated(75, ">", 75)).toBe(false);
    expect(isThresholdViolated(60, ">", 75)).toBe(false);
  });

  it("viola quando o valor fica abaixo do limite (operador <)", () => {
    expect(isThresholdViolated(4.9, "<", 5)).toBe(true);
  });

  it("não viola quando o valor é igual ou acima do limite (operador <)", () => {
    expect(isThresholdViolated(5, "<", 5)).toBe(false);
    expect(isThresholdViolated(8, "<", 5)).toBe(false);
  });

  it("cobre os limites reais do projeto", () => {
    // temperatura: warning > 75, critical > 90
    expect(isThresholdViolated(74.9, ">", 75)).toBe(false);
    expect(isThresholdViolated(75.1, ">", 75)).toBe(true);
    expect(isThresholdViolated(90, ">", 90)).toBe(false);
    expect(isThresholdViolated(90.1, ">", 90)).toBe(true);

    // vibração: warning > 5, critical > 8
    expect(isThresholdViolated(5, ">", 5)).toBe(false);
    expect(isThresholdViolated(5.1, ">", 5)).toBe(true);
    expect(isThresholdViolated(8, ">", 8)).toBe(false);
    expect(isThresholdViolated(8.1, ">", 8)).toBe(true);
  });
});

describe("getMachineAlertLevel", () => {
  it("retorna normal quando não há alertas abertos", () => {
    expect(getMachineAlertLevel(0, false)).toBe("normal");
  });

  it("retorna warning quando há alertas abertos sem crítico", () => {
    expect(getMachineAlertLevel(1, false)).toBe("warning");
    expect(getMachineAlertLevel(3, false)).toBe("warning");
  });

  it("retorna critical quando existe alerta crítico aberto", () => {
    expect(getMachineAlertLevel(1, true)).toBe("critical");
    expect(getMachineAlertLevel(5, true)).toBe("critical");
  });

  it("prioriza critical sobre warning", () => {
    expect(getMachineAlertLevel(2, true)).toBe("critical");
  });
});