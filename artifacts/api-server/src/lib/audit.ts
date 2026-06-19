import { db, auditLogsTable } from "@workspace/db";

export async function createAuditLog(params: {
  actor: string;
  actorType: "admin" | "user" | "system";
  action: string;
  targetUserId?: number;
  details: string;
}): Promise<void> {
  await db.insert(auditLogsTable).values({
    actor: params.actor,
    actorType: params.actorType,
    action: params.action,
    targetUserId: params.targetUserId ?? null,
    details: params.details,
  });
}
