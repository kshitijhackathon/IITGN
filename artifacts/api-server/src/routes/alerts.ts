import { Router } from "express";
import { db, alertsTable, usersTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireUserAuth, requireAdminAuth } from "../middlewares/auth";
import { createAuditLog } from "../lib/audit";

const router = Router();

/* ── MY ALERTS ── */
router.get("/alerts/me", requireUserAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId as number;
  const alerts = await db.select().from(alertsTable).where(eq(alertsTable.userId, userId)).orderBy(desc(alertsTable.createdAt));
  res.json(alerts);
});

/* ── ALL ALERTS (admin) ── */
router.get("/alerts", requireAdminAuth, async (req, res): Promise<void> => {
  const { severity, status, userId: userIdQ } = req.query as Record<string, string | undefined>;

  const alerts = await db
    .select({
      id: alertsTable.id,
      userId: alertsTable.userId,
      alertType: alertsTable.alertType,
      severity: alertsTable.severity,
      description: alertsTable.description,
      status: alertsTable.status,
      riskImpact: alertsTable.riskImpact,
      createdAt: alertsTable.createdAt,
      userName: usersTable.name,
      userEmail: usersTable.email,
    })
    .from(alertsTable)
    .leftJoin(usersTable, eq(alertsTable.userId, usersTable.id))
    .orderBy(desc(alertsTable.createdAt));

  let filtered = alerts;
  if (severity) filtered = filtered.filter((a) => a.severity === severity);
  if (status) filtered = filtered.filter((a) => a.status === status);
  if (userIdQ) {
    const uid = parseInt(userIdQ, 10);
    if (!isNaN(uid)) filtered = filtered.filter((a) => a.userId === uid);
  }

  res.json(filtered.map((a) => ({ ...a, userName: a.userName ?? "Unknown", userEmail: a.userEmail ?? "" })));
});

/* ── RESOLVE ALERT (admin) ── */
router.post("/alerts/:alertId/resolve", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.alertId) ? req.params.alertId[0] : req.params.alertId;
  const alertId = parseInt(raw, 10);
  if (isNaN(alertId)) { res.status(400).json({ error: "Invalid alertId" }); return; }

  const [alert] = await db.update(alertsTable).set({ status: "resolved" }).where(eq(alertsTable.id, alertId)).returning();
  if (!alert) { res.status(404).json({ error: "Alert not found" }); return; }

  const adminEmail = (req as any).adminEmail;
  await createAuditLog({ actor: adminEmail, actorType: "admin", action: "ALERT_RESOLVED", targetUserId: alert.userId, details: `Alert #${alertId} marked as resolved` });

  res.json(alert);
});

/* ── INVESTIGATE ALERT (admin) ── */
router.post("/alerts/:alertId/investigate", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.alertId) ? req.params.alertId[0] : req.params.alertId;
  const alertId = parseInt(raw, 10);
  if (isNaN(alertId)) { res.status(400).json({ error: "Invalid alertId" }); return; }

  const [alert] = await db.update(alertsTable).set({ status: "under_investigation" }).where(eq(alertsTable.id, alertId)).returning();
  if (!alert) { res.status(404).json({ error: "Alert not found" }); return; }

  const adminEmail = (req as any).adminEmail;
  await createAuditLog({ actor: adminEmail, actorType: "admin", action: "ALERT_UNDER_INVESTIGATION", targetUserId: alert.userId, details: `Alert #${alertId} marked as under investigation` });

  res.json(alert);
});

export default router;
