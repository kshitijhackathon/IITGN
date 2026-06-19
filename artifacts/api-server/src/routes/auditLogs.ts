import { Router } from "express";
import { db, auditLogsTable } from "@workspace/db";
import { eq, desc, ilike } from "drizzle-orm";
import { requireAdminAuth } from "../middlewares/auth";

const router = Router();

router.get("/audit-logs", requireAdminAuth, async (req, res): Promise<void> => {
  const { userId: userIdQ, action } = req.query as Record<string, string | undefined>;

  const logs = await db.select().from(auditLogsTable).orderBy(desc(auditLogsTable.timestamp)).limit(200);

  let filtered = logs;
  if (userIdQ) {
    const uid = parseInt(userIdQ, 10);
    if (!isNaN(uid)) filtered = filtered.filter((l) => l.targetUserId === uid);
  }
  if (action) {
    filtered = filtered.filter((l) => l.action.toLowerCase().includes(action.toLowerCase()));
  }

  res.json(filtered);
});

export default router;
