import { Router } from "express";
import { db, transactionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireUserAuth, requireAdminAuth } from "../middlewares/auth";
import { applyRiskEvent } from "../lib/risk-engine";
import { createAuditLog } from "../lib/audit";

const router = Router();

function formatTx(t: any) {
  return { ...t, amount: parseFloat(t.amount) };
}

/* ── CREATE TRANSACTION ── */
router.post("/transactions", requireUserAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId as number;
  const { receiverAccount, receiverName, amount, location, deviceId, note } = req.body;

  if (!receiverAccount || !receiverName || amount == null) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const parsedAmount = parseFloat(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    res.status(400).json({ error: "Invalid amount" });
    return;
  }

  const isLarge = parsedAmount > 50000;
  const riskImpact = isLarge ? 20 : 0;
  const status = isLarge ? "flagged" : "completed";

  const [tx] = await db.insert(transactionsTable).values({
    userId,
    receiverAccount,
    receiverName,
    amount: parsedAmount.toFixed(2),
    status,
    riskImpact,
    location: location ?? null,
    deviceId: deviceId ?? null,
    note: note ?? null,
  }).returning();

  if (isLarge) {
    await applyRiskEvent(userId, "large_transaction");
  }

  await createAuditLog({ actor: `user:${userId}`, actorType: "user", action: "TRANSACTION_CREATED", targetUserId: userId, details: `Transaction of ₹${parsedAmount} to ${receiverName} (${status})` });

  res.status(201).json(formatTx(tx));
});

/* ── MY TRANSACTIONS ── */
router.get("/transactions/me", requireUserAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId as number;
  const txs = await db.select().from(transactionsTable).where(eq(transactionsTable.userId, userId)).orderBy(desc(transactionsTable.timestamp));
  res.json(txs.map(formatTx));
});

/* ── USER TRANSACTIONS (admin) ── */
router.get("/transactions/:userId", requireAdminAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const userId = parseInt(raw, 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }
  const txs = await db.select().from(transactionsTable).where(eq(transactionsTable.userId, userId)).orderBy(desc(transactionsTable.timestamp));
  res.json(txs.map(formatTx));
});

export default router;
