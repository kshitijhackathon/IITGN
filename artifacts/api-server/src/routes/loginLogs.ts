import { Router } from "express";
import { db, loginLogsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireUserAuth, requireAdminAuth } from "../middlewares/auth";

const router = Router();

/* ── MY LOGIN HISTORY ── */
router.get("/login-logs/me", requireUserAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId as number;
  const logs = await db.select().from(loginLogsTable).where(eq(loginLogsTable.userId, userId)).orderBy(desc(loginLogsTable.timestamp)).limit(50);
  res.json(logs);
});

/* ── USER LOGIN HISTORY (admin) ── */
router.get("/login-logs/:userId", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }
  const logs = await db.select().from(loginLogsTable).where(eq(loginLogsTable.userId, userId)).orderBy(desc(loginLogsTable.timestamp)).limit(50);
  res.json(logs);
});

export default router;
