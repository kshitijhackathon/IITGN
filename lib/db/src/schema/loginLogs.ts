import { pgTable, text, serial, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const loginStatusEnum = pgEnum("login_status", ["success", "failed", "suspicious"]);

export const loginLogsTable = pgTable("login_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  deviceId: text("device_id").notNull(),
  browser: text("browser").notNull().default("Unknown"),
  os: text("os").notNull().default("Unknown"),
  ip: text("ip").notNull().default("0.0.0.0"),
  location: text("location"),
  status: loginStatusEnum("status").notNull().default("success"),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const insertLoginLogSchema = createInsertSchema(loginLogsTable).omit({ id: true, timestamp: true });
export type InsertLoginLog = z.infer<typeof insertLoginLogSchema>;
export type LoginLog = typeof loginLogsTable.$inferSelect;
