import { Router } from "express";
import { db, usersTable, alertsTable, transactionsTable, loginLogsTable, riskEventsTable } from "@workspace/db";
import { eq, desc, gte, and, count, sql } from "drizzle-orm";
import { requireAdminAuth, requireUserAuth } from "../middlewares/auth";

const router = Router();

/* ── ADMIN DASHBOARD SUMMARY ── */
router.get("/dashboard/summary", requireAdminAuth, async (req, res): Promise<void> => {
  const [
    totalUsersResult,
    activeUsersResult,
    highRiskResult,
    criticalRiskResult,
    totalAlertsResult,
    openAlertsResult,
    flaggedTxResult,
    totalTxResult,
    newUsersTodayResult,
  ] = await Promise.all([
    db.select({ count: count() }).from(usersTable),
    db.select({ count: count() }).from(usersTable).where(eq(usersTable.status, "active")),
    db.select({ count: count() }).from(usersTable).where(eq(usersTable.riskLevel, "high")),
    db.select({ count: count() }).from(usersTable).where(eq(usersTable.riskLevel, "critical")),
    db.select({ count: count() }).from(alertsTable),
    db.select({ count: count() }).from(alertsTable).where(eq(alertsTable.status, "open")),
    db.select({ count: count() }).from(transactionsTable).where(eq(transactionsTable.status, "flagged")),
    db.select({ count: count() }).from(transactionsTable),
    db.select({ count: count() }).from(usersTable).where(gte(usersTable.createdAt, new Date(new Date().setHours(0, 0, 0, 0)))),
  ]);

  const fraudIncidents = (criticalRiskResult[0]?.count ?? 0) + (flaggedTxResult[0]?.count ?? 0);

  res.json({
    totalUsers: totalUsersResult[0]?.count ?? 0,
    activeUsers: activeUsersResult[0]?.count ?? 0,
    highRiskUsers: highRiskResult[0]?.count ?? 0,
    criticalRiskUsers: criticalRiskResult[0]?.count ?? 0,
    totalAlerts: totalAlertsResult[0]?.count ?? 0,
    openAlerts: openAlertsResult[0]?.count ?? 0,
    fraudIncidents,
    totalTransactions: totalTxResult[0]?.count ?? 0,
    flaggedTransactions: flaggedTxResult[0]?.count ?? 0,
    newUsersToday: newUsersTodayResult[0]?.count ?? 0,
  });
});

/* ── RISK DISTRIBUTION ── */
router.get("/dashboard/risk-distribution", requireAdminAuth, async (req, res): Promise<void> => {
  const [safeR, mediumR, highR, criticalR] = await Promise.all([
    db.select({ count: count() }).from(usersTable).where(eq(usersTable.riskLevel, "safe")),
    db.select({ count: count() }).from(usersTable).where(eq(usersTable.riskLevel, "medium")),
    db.select({ count: count() }).from(usersTable).where(eq(usersTable.riskLevel, "high")),
    db.select({ count: count() }).from(usersTable).where(eq(usersTable.riskLevel, "critical")),
  ]);
  res.json({
    safe: safeR[0]?.count ?? 0,
    medium: mediumR[0]?.count ?? 0,
    high: highR[0]?.count ?? 0,
    critical: criticalR[0]?.count ?? 0,
  });
});

/* ── RECENT ALERTS ── */
router.get("/dashboard/recent-alerts", requireAdminAuth, async (req, res): Promise<void> => {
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
    .orderBy(desc(alertsTable.createdAt))
    .limit(10);
  res.json(alerts.map((a) => ({ ...a, userName: a.userName ?? "Unknown", userEmail: a.userEmail ?? "" })));
});

/* ── ALERT TREND (last 7 days) ── */
router.get("/dashboard/alert-trend", requireAdminAuth, async (req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT DATE(created_at AT TIME ZONE 'UTC') as date, COUNT(*)::int as count
    FROM alerts
    WHERE created_at >= NOW() - INTERVAL '7 days'
    GROUP BY DATE(created_at AT TIME ZONE 'UTC')
    ORDER BY date ASC
  `);
  const rows = result.rows as { date: string; count: number }[];

  // Fill gaps with zeros for all 7 days
  const trend: { date: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const found = rows.find((r) => String(r.date).startsWith(dateStr));
    trend.push({ date: dateStr, count: found ? Number(found.count) : 0 });
  }

  res.json(trend);
});

/* ── HIGH RISK USERS ── */
router.get("/dashboard/high-risk-users", requireAdminAuth, async (req, res): Promise<void> => {
  const users = await db
    .select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      riskScore: usersTable.riskScore,
      riskLevel: usersTable.riskLevel,
      status: usersTable.status,
      lastActivity: usersTable.lastActivity,
    })
    .from(usersTable)
    .where(sql`${usersTable.riskLevel} IN ('high', 'critical')`)
    .orderBy(desc(usersTable.riskScore))
    .limit(10);

  const results = await Promise.all(
    users.map(async (u) => {
      const [alertCount] = await db.select({ count: count() }).from(alertsTable).where(eq(alertsTable.userId, u.id));
      return { ...u, alertCount: alertCount?.count ?? 0 };
    })
  );

  res.json(results);
});

/* ── USER DASHBOARD (for mobile/user panel) ── */
router.get("/dashboard/user-summary", requireUserAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId as number;

  const [user, recentAlerts, recentTransactions, recentLoginLogs, devices, riskTimeline] = await Promise.all([
    db.select().from(usersTable).where(eq(usersTable.id, userId)).then((r) => r[0]),
    db.select().from(alertsTable).where(eq(alertsTable.userId, userId)).orderBy(desc(alertsTable.createdAt)).limit(5),
    db.select().from(transactionsTable).where(eq(transactionsTable.userId, userId)).orderBy(desc(transactionsTable.timestamp)).limit(5),
    db.select().from(loginLogsTable).where(eq(loginLogsTable.userId, userId)).orderBy(desc(loginLogsTable.timestamp)).limit(5),
    db.select().from(devicesTable).where(eq(devicesTable.userId, userId)).orderBy(desc(devicesTable.lastUsed)),
    db.select().from(riskEventsTable).where(eq(riskEventsTable.userId, userId)).orderBy(desc(riskEventsTable.createdAt)).limit(10),
  ]);

  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  res.json({
    user: {
      id: user.id, name: user.name, email: user.email, mobile: user.mobile,
      riskScore: user.riskScore, riskLevel: user.riskLevel, status: user.status,
      createdAt: user.createdAt, lastActivity: user.lastActivity,
    },
    recentAlerts,
    recentTransactions: recentTransactions.map((t) => ({ ...t, amount: parseFloat(t.amount) })),
    recentLoginLogs,
    devices,
    riskTimeline,
  });
});

export default router;
