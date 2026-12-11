export type AlertLevel = "normal" | "warning" | "critical";
export type RuleOperator = ">" | "<";

export function isThresholdViolated(
  value: number,
  operator: RuleOperator,
  threshold: number
): boolean {
  if (operator === ">") {
    return value > threshold;
  }

  return value < threshold;
}

export function getMachineAlertLevel(
  openAlerts: number,
  hasCritical: boolean
): AlertLevel {
  if (openAlerts <= 0) {
    return "normal";
  }

  return hasCritical ? "critical" : "warning";
}