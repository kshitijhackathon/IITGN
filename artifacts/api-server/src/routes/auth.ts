import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, adminsTable, loginLogsTable, devicesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { signUserToken, signAdminToken } from "../lib/jwt";
import { requireUserAuth, requireAdminAuth } from "../middlewares/auth";
import { applyRiskEvent } from "../lib/risk-engine";
import { createAuditLog } from "../lib/audit";
import { logger } from "../lib/logger";

const router = Router();

/* ── USER REGISTER ── */
router.post("/auth/register", async (req, res): Promise<void> => {
  const { name, email, mobile, password, deviceId, browser, os, ip, screenResolution, location } = req.body;
  if (!name || !email || !mobile || !password) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const existing = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email));
  if (existing.length > 0) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    name,
    email,
    mobile,
    passwordHash,
    riskScore: 0,
    riskLevel: "safe",
    status: "active",
    lastActivity: new Date(),
  }).returning();

  // Record device if provided
  const devId = deviceId ?? `dev-${Date.now()}`;
  await db.insert(devicesTable).values({
    userId: user.id,
    deviceId: devId,
    browser: browser ?? "Unknown",
    os: os ?? "Unknown",
    ip: ip ?? req.ip ?? "0.0.0.0",
    location: location ?? null,
    isTrusted: true,
    lastUsed: new Date(),
  });

  // Record login
  await db.insert(loginLogsTable).values({
    userId: user.id,
    deviceId: devId,
    browser: browser ?? "Unknown",
    os: os ?? "Unknown",
    ip: ip ?? req.ip ?? "0.0.0.0",
    location: location ?? null,
    status: "success",
  });

  await createAuditLog({ actor: email, actorType: "user", action: "USER_REGISTERED", targetUserId: user.id, details: `New user registered: ${name}` });

  const token = signUserToken({ userId: user.id, email: user.email });
  res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      riskScore: user.riskScore,
      riskLevel: user.riskLevel,
      status: user.status,
      createdAt: user.createdAt,
      lastActivity: user.lastActivity,
    },
  });
});

/* ── USER LOGIN ── */
router.post("/auth/login", async (req, res): Promise<void> => {
  const { email, password, deviceId, browser, os, ip, screenResolution, location } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    // Record failed login and increase risk
    await db.insert(loginLogsTable).values({
      userId: user.id,
      deviceId: deviceId ?? "unknown",
      browser: browser ?? "Unknown",
      os: os ?? "Unknown",
      ip: ip ?? req.ip ?? "0.0.0.0",
      location: location ?? null,
      status: "failed",
    });
    await applyRiskEvent(user.id, "failed_login");
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  if (user.status === "blocked") {
    res.status(403).json({ error: "Account is blocked" });
    return;
  }

  const devId = deviceId ?? `dev-${Date.now()}`;

  // Check if this is a new device
  const knownDevices = await db.select({ deviceId: devicesTable.deviceId }).from(devicesTable).where(eq(devicesTable.userId, user.id));
  const isNewDevice = !knownDevices.some((d) => d.deviceId === devId);

  if (isNewDevice) {
    await db.insert(devicesTable).values({
      userId: user.id,
      deviceId: devId,
      browser: browser ?? "Unknown",
      os: os ?? "Unknown",
      ip: ip ?? req.ip ?? "0.0.0.0",
      location: location ?? null,
      isTrusted: false,
      lastUsed: new Date(),
    });
    await applyRiskEvent(user.id, "new_device");
  } else {
    await db.update(devicesTable).set({ lastUsed: new Date() }).where(and(eq(devicesTable.userId, user.id), eq(devicesTable.deviceId, devId)));
  }

  await db.insert(loginLogsTable).values({
    userId: user.id,
    deviceId: devId,
    browser: browser ?? "Unknown",
    os: os ?? "Unknown",
    ip: ip ?? req.ip ?? "0.0.0.0",
    location: location ?? null,
    status: "success",
  });

  await db.update(usersTable).set({ lastActivity: new Date() }).where(eq(usersTable.id, user.id));
  await createAuditLog({ actor: email, actorType: "user", action: "USER_LOGIN", targetUserId: user.id, details: `Login from ${browser ?? "Unknown"} on ${os ?? "Unknown"}` });

  const [updatedUser] = await db.select().from(usersTable).where(eq(usersTable.id, user.id));
  const token = signUserToken({ userId: user.id, email: user.email });
  res.json({
    token,
    user: {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      mobile: updatedUser.mobile,
      riskScore: updatedUser.riskScore,
      riskLevel: updatedUser.riskLevel,
      status: updatedUser.status,
      createdAt: updatedUser.createdAt,
      lastActivity: updatedUser.lastActivity,
    },
  });
});

/* ── USER LOGOUT ── */
router.post("/auth/logout", requireUserAuth, async (req, res): Promise<void> => {
  res.json({ success: true, message: "Logged out" });
});

/* ── USER ME ── */
router.get("/auth/me", requireUserAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId as number;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    riskScore: user.riskScore,
    riskLevel: user.riskLevel,
    status: user.status,
    createdAt: user.createdAt,
    lastActivity: user.lastActivity,
  });
});

/* ── ADMIN LOGIN ── */
router.post("/auth/admin/login", async (req, res): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }

  const [admin] = await db.select().from(adminsTable).where(eq(adminsTable.email, email));
  if (!admin) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  await createAuditLog({ actor: email, actorType: "admin", action: "ADMIN_LOGIN", details: `Admin logged in` });

  const token = signAdminToken({ adminId: admin.id, email: admin.email });
  res.json({
    token,
    user: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
      mobile: "",
      riskScore: 0,
      riskLevel: "safe",
      status: "active",
      createdAt: admin.createdAt,
      lastActivity: null,
    },
  });
});

/* ── ADMIN LOGOUT ── */
router.post("/auth/admin/logout", requireAdminAuth, async (req, res): Promise<void> => {
  res.json({ success: true, message: "Admin logged out" });
});

/* ── ADMIN ME ── */
router.get("/auth/admin/me", requireAdminAuth, async (req, res): Promise<void> => {
  const adminId = (req as any).adminId as number;
  const [admin] = await db.select().from(adminsTable).where(eq(adminsTable.id, adminId));
  if (!admin) {
    res.status(401).json({ error: "Admin not found" });
    return;
  }
  res.json({ id: admin.id, name: admin.name, email: admin.email, role: admin.role });
});

/* ── PASSWORD RESET REQUEST ── */
router.post("/auth/request-password-reset", async (req, res): Promise<void> => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ error: "Email required" });
    return;
  }
  const [user] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email));
  if (user) {
    await applyRiskEvent(user.id, "password_reset");
    await createAuditLog({ actor: email, actorType: "user", action: "PASSWORD_RESET_REQUESTED", targetUserId: user.id, details: "Password reset requested" });
  }
  res.json({ success: true, message: "If account exists, reset instructions sent" });
});

export default router;
