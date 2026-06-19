import { db, usersTable, alertsTable, riskEventsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

export type RiskEventType =
  | "new_device"
  | "new_location"
  | "failed_login"
  | "password_reset"
  | "large_transaction"
  | "suspicious_activity"
  | "multiple_failed_logins"
  | "account_recovery"
  | "impossible_travel";

const RISK_DELTAS: Record<RiskEventType, number> = {
  new_device: 25,
  new_location: 30,
  failed_login: 5,
  multiple_failed_logins: 15,
  password_reset: 10,
  large_transaction: 20,
  suspicious_activity: 40,
  account_recovery: 35,
  impossible_travel: 45,
};

const RISK_DESCRIPTIONS: Record<RiskEventType, string> = {
  new_device: "Login from a new unrecognized device",
  new_location: "Login from a new geographic location",
  failed_login: "Failed login attempt",
  multiple_failed_logins: "Multiple consecutive failed login attempts",
  password_reset: "Password reset requested",
  large_transaction: "Large transaction exceeding normal threshold",
  suspicious_activity: "Suspicious behavioral pattern detected",
  account_recovery: "Account recovery attempt",
  impossible_travel: "Impossible travel detected - login from different geographic region",
};

const ALERT_TYPES: Partial<Record<RiskEventType, string>> = {
  new_device: "New Device Detected",
  new_location: "New Location Login",
  multiple_failed_logins: "Multiple Failed Login Attempts",
  password_reset: "Password Reset Requested",
  large_transaction: "Large Transaction",
  suspicious_activity: "Suspicious Activity Detected",
  account_recovery: "Suspicious Recovery Attempt",
  impossible_travel: "Impossible Travel Detected",
};

function computeRiskLevel(score: number): "safe" | "medium" | "high" | "critical" {
  if (score <= 30) return "safe";
  if (score <= 60) return "medium";
  if (score <= 80) return "high";
  return "critical";
}

function computeAlertSeverity(delta: number): "low" | "medium" | "high" | "critical" {
  if (delta <= 10) return "low";
  if (delta <= 20) return "medium";
  if (delta <= 35) return "high";
  return "critical";
}

export async function applyRiskEvent(
  userId: number,
  eventType: RiskEventType
): Promise<void> {
  const [user] = await db
    .select({ riskScore: usersTable.riskScore })
    .from(usersTable)
    .where(eq(usersTable.id, userId));

  if (!user) return;

  const delta = RISK_DELTAS[eventType];
  const before = user.riskScore;
  const after = Math.min(100, before + delta);
  const newLevel = computeRiskLevel(after);

  await db
    .update(usersTable)
    .set({ riskScore: after, riskLevel: newLevel, lastActivity: new Date() })
    .where(eq(usersTable.id, userId));

  await db.insert(riskEventsTable).values({
    userId,
    eventType,
    riskDelta: delta,
    riskScoreBefore: before,
    riskScoreAfter: after,
    description: RISK_DESCRIPTIONS[eventType],
  });

  const alertType = ALERT_TYPES[eventType];
  if (alertType) {
    await db.insert(alertsTable).values({
      userId,
      alertType,
      severity: computeAlertSeverity(delta),
      description: RISK_DESCRIPTIONS[eventType],
      status: "open",
      riskImpact: delta,
    });
  }

  logger.info({ userId, eventType, before, after, delta }, "Risk event applied");
}
