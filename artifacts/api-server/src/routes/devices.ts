import { Router } from "express";
import { db, devicesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireUserAuth, requireAdminAuth } from "../middlewares/auth";

const router = Router();

/* ── MY DEVICES ── */
router.get("/devices/me", requireUserAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId as number;
  const devices = await db.select().from(devicesTable).where(eq(devicesTable.userId, userId)).orderBy(desc(devicesTable.lastUsed));
  res.json(devices);
});

/* ── USER DEVICES (admin) ── */
router.get("/devices/:userId", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }
  const devices = await db.select().from(devicesTable).where(eq(devicesTable.userId, userId)).orderBy(desc(devicesTable.lastUsed));
  res.json(devices);
});

export default router;
