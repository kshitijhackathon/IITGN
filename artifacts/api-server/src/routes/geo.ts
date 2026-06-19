import { Router } from "express";
import { db, loginLogsTable, usersTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { requireAdminAuth } from "../middlewares/auth";

const router = Router();

router.get("/geo/login-locations", requireAdminAuth, async (req, res): Promise<void> => {
  const logs = await db
    .select({
      userId: loginLogsTable.userId,
      ip: loginLogsTable.ip,
      location: loginLogsTable.location,
      timestamp: loginLogsTable.timestamp,
      userName: usersTable.name,
    })
    .from(loginLogsTable)
    .leftJoin(usersTable, eq(loginLogsTable.userId, usersTable.id))
    .orderBy(desc(loginLogsTable.timestamp))
    .limit(50);

  res.json(
    logs.map((l) => ({
      userId: l.userId,
      userName: l.userName ?? "Unknown",
      ip: l.ip,
      location: l.location ?? "Unknown",
      city: l.location ? l.location.split(",")[0]?.trim() ?? null : null,
      country: l.location ? l.location.split(",")[1]?.trim() ?? null : null,
      timestamp: l.timestamp,
    }))
  );
});

export default router;
