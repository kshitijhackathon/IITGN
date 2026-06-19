import { Router } from "express";
import { db, usersTable, devicesTable, loginLogsTable, transactionsTable, alertsTable, riskEventsTable } from "@workspace/db";
import { eq, desc, or, ilike } from "drizzle-orm";
import { requireAdminAuth } from "../middlewares/auth";
import { createAuditLog } from "../lib/audit";

const router = Router();

function formatUser(user: any) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    riskScore: user.riskScore,
    riskLevel: user.riskLevel,
    status: user.status,
    createdAt: user.createdAt,
    lastActivity: user.lastActivity,
  };
}

/* ── LIST USERS (admin) ── */
router.get("/users", requireAdminAuth, async (req, res): Promise<void> => {
  const { riskLevel, status, search } = req.query as Record<string, string | undefined>;
  let query = db.select().from(usersTable).$dynamic();

  const conditions = [];
  if (riskLevel) conditions.push(eq(usersTable.riskLevel, riskLevel as any));
  if (status) conditions.push(eq(usersTable.status, status as any));
  if (search) {
    conditions.push(or(ilike(usersTable.name, `%${search}%`), ilike(usersTable.email, `%${search}%`))!);
  }

  const users = conditions.length > 0
    ? await db.select().from(usersTable).where(conditions.length === 1 ? conditions[0] : conditions.reduce((a: any, b: any) => ({ ...a })))
    : await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));

  res.json(users.map(formatUser));
});

/* ── GET USER (admin) ── */
router.get("/users/:userId", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const adminEmail = (req as any).adminEmail;
  await createAuditLog({ actor: adminEmail, actorType: "admin", action: "ADMIN_VIEWED_USER", targetUserId: userId, details: `Admin viewed user profile: ${user.name}` });

  res.json(formatUser(user));
});

/* ── USER INVESTIGATION (admin) ── */
router.get("/users/:userId/investigation", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const [devices, loginLogs, transactions, alerts, riskTimeline] = await Promise.all([
    db.select().from(devicesTable).where(eq(devicesTable.userId, userId)).orderBy(desc(devicesTable.lastUsed)),
    db.select().from(loginLogsTable).where(eq(loginLogsTable.userId, userId)).orderBy(desc(loginLogsTable.timestamp)).limit(50),
    db.select().from(transactionsTable).where(eq(transactionsTable.userId, userId)).orderBy(desc(transactionsTable.timestamp)).limit(50),
    db.select().from(alertsTable).where(eq(alertsTable.userId, userId)).orderBy(desc(alertsTable.createdAt)).limit(50),
    db.select().from(riskEventsTable).where(eq(riskEventsTable.userId, userId)).orderBy(desc(riskEventsTable.createdAt)).limit(30),
  ]);

  const adminEmail = (req as any).adminEmail;
  await createAuditLog({ actor: adminEmail, actorType: "admin", action: "ADMIN_INVESTIGATION", targetUserId: userId, details: `Admin launched investigation on user: ${user.name}` });

  res.json({
    user: formatUser(user),
    devices,
    loginLogs,
    transactions: transactions.map((t) => ({ ...t, amount: parseFloat(t.amount) })),
    alerts,
    riskTimeline,
  });
});

/* ── BLOCK USER (admin) ── */
router.post("/users/:userId/block", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }

  await db.update(usersTable).set({ status: "blocked" }).where(eq(usersTable.id, userId));
  const adminEmail = (req as any).adminEmail;
  await createAuditLog({ actor: adminEmail, actorType: "admin", action: "ADMIN_BLOCKED_USER", targetUserId: userId, details: "User account blocked by admin" });
  res.json({ success: true, message: "User blocked" });
});

/* ── UNBLOCK USER (admin) ── */
router.post("/users/:userId/unblock", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }

  await db.update(usersTable).set({ status: "active" }).where(eq(usersTable.id, userId));
  const adminEmail = (req as any).adminEmail;
  await createAuditLog({ actor: adminEmail, actorType: "admin", action: "ADMIN_UNBLOCKED_USER", targetUserId: userId, details: "User account unblocked by admin" });
  res.json({ success: true, message: "User unblocked" });
});

/* ── FREEZE USER (admin) ── */
router.post("/users/:userId/freeze", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }

  await db.update(usersTable).set({ status: "frozen" }).where(eq(usersTable.id, userId));
  const adminEmail = (req as any).adminEmail;
  await createAuditLog({ actor: adminEmail, actorType: "admin", action: "ADMIN_FROZE_ACCOUNT", targetUserId: userId, details: "User account frozen by admin" });
  res.json({ success: true, message: "Account frozen" });
});

/* ── RISK TIMELINE (admin) ── */
router.get("/users/:userId/risk-timeline", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }

  const events = await db.select().from(riskEventsTable).where(eq(riskEventsTable.userId, userId)).orderBy(desc(riskEventsTable.createdAt)).limit(50);
  res.json(events);
});

export default router;
