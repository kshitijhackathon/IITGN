import { db } from "@workspace/db";
import {
  adminsTable as admins,
  usersTable as users,
  devicesTable as devices,
  transactionsTable as transactions,
  alertsTable as alerts,
  loginLogsTable as loginLogs,
  riskEventsTable as riskEvents,
  auditLogsTable as auditLogs,
} from "@workspace/db";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("Seeding database...");

  // ── Admins ──────────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash("admin123", 10);
  const [admin] = await db
    .insert(admins)
    .values({ name: "Fraud Analyst", email: "admin@fraudshield.com", passwordHash: adminHash, role: "senior_analyst" })
    .onConflictDoNothing()
    .returning();
  console.log("Admin seeded:", admin?.email ?? "already exists");

  // ── Users ───────────────────────────────────────────────────────────────────
  const pass = await bcrypt.hash("password123", 10);
  const userData = [
    { name: "Rahul Sharma",  email: "rahul@example.com",  mobile: "+91-9876543210", passwordHash: pass, riskScore: "72", riskLevel: "high"     as const, status: "active"  as const, city: "Mumbai",    state: "Maharashtra", country: "India" },
    { name: "Priya Patel",   email: "priya@example.com",  mobile: "+91-9123456789", passwordHash: pass, riskScore: "28", riskLevel: "safe"     as const, status: "active"  as const, city: "Ahmedabad", state: "Gujarat",     country: "India" },
    { name: "Amit Kumar",    email: "amit@example.com",   mobile: "+91-9555123456", passwordHash: pass, riskScore: "88", riskLevel: "critical"  as const, status: "active"  as const, city: "Delhi",     state: "Delhi",       country: "India" },
    { name: "Sneha Reddy",   email: "sneha@example.com",  mobile: "+91-9888012345", passwordHash: pass, riskScore: "55", riskLevel: "medium"    as const, status: "active"  as const, city: "Hyderabad", state: "Telangana",   country: "India" },
    { name: "Vijay Nair",    email: "vijay@example.com",  mobile: "+91-9700234567", passwordHash: pass, riskScore: "15", riskLevel: "safe"     as const, status: "blocked" as const, city: "Kochi",     state: "Kerala",      country: "India" },
    { name: "Demo User",     email: "demo@example.com",   mobile: "+91-9000000001", passwordHash: pass, riskScore: "40", riskLevel: "medium"    as const, status: "active"  as const, city: "Bengaluru", state: "Karnataka",   country: "India" },
  ];
  await db.insert(users).values(userData).onConflictDoNothing();
  const allUsers = await db.select().from(users);
  console.log("Users total:", allUsers.length);
  if (allUsers.length === 0) { console.error("No users"); return; }

  // ── Devices ─────────────────────────────────────────────────────────────────
  const deviceData = allUsers.flatMap((u, i) => [
    { userId: u.id, deviceId: `device-${u.id}-primary`,   deviceName: i % 2 === 0 ? "iPhone 15 Pro" : "Samsung Galaxy S24", browser: "Safari",  os: i % 2 === 0 ? "iOS 17" : "Android 14", ip: `103.${10+i}.20.1`,  isTrusted: true,  lastSeenAt: new Date() },
    { userId: u.id, deviceId: `device-${u.id}-secondary`, deviceName: "MacBook Pro",                                         browser: "Chrome",  os: "macOS 14",                             ip: `49.${36+i}.50.1`,   isTrusted: i !== 0, lastSeenAt: new Date(Date.now() - 86400000 * 2) },
  ]);
  await db.insert(devices).values(deviceData).onConflictDoNothing();
  console.log("Devices seeded:", deviceData.length);

  // ── Transactions ─────────────────────────────────────────────────────────────
  const receivers = [
    { acc: "1234567890", name: "Amazon Pay"  },
    { acc: "9876543210", name: "Flipkart"    },
    { acc: "1122334455", name: "Swiggy"      },
    { acc: "5544332211", name: "Zomato"      },
    { acc: "6677889900", name: "PhonePe"     },
  ];
  const txData = allUsers.flatMap((u) =>
    Array.from({ length: 8 }, (_, ti) => {
      const riskScore = Math.floor(Math.random() * 100);
      const r = receivers[ti % 5];
      return {
        userId: u.id,
        receiverAccount: r.acc,
        receiverName: r.name,
        amount: (Math.random() * 50000 + 500).toFixed(2),
        deviceId: `device-${u.id}-primary`,
        location: ["Mumbai", "Delhi", "Bangalore", "Hyderabad"][ti % 4],
        riskImpact: riskScore > 70 ? 10 : riskScore > 40 ? 5 : 0,
        status: riskScore > 80 ? ("flagged" as const) : riskScore > 60 ? ("blocked" as const) : ("completed" as const),
        timestamp: new Date(Date.now() - ti * 3 * 86400000),
      };
    })
  );
  await db.insert(transactions).values(txData).onConflictDoNothing();
  console.log("Transactions seeded:", txData.length);

  // ── Alerts ──────────────────────────────────────────────────────────────────
  const alertDefs = [
    { alertType: "new_device",    severity: "high"     as const, description: "Unusual login from new device in unknown location" },
    { alertType: "brute_force",   severity: "critical" as const, description: "Multiple failed login attempts detected" },
    { alertType: "high_value_tx", severity: "medium"   as const, description: "High-value transaction flagged for review" },
  ];
  const alertData = allUsers.flatMap((u, ui) =>
    alertDefs.map((a, ai) => ({
      userId: u.id,
      alertType: a.alertType,
      severity: a.severity,
      description: a.description,
      riskImpact: a.severity === "critical" ? 15 : a.severity === "high" ? 10 : 5,
      status: ai === 0 ? ("open" as const) : ai === 1 ? ("under_investigation" as const) : ("resolved" as const),
      createdAt: new Date(Date.now() - ui * 86400000 - ai * 3600000),
    }))
  );
  await db.insert(alerts).values(alertData).onConflictDoNothing();
  console.log("Alerts seeded:", alertData.length);

  // ── Login Logs ──────────────────────────────────────────────────────────────
  const loginData = allUsers.flatMap((u, ui) =>
    Array.from({ length: 5 }, (_, li) => ({
      userId: u.id,
      ip: `103.${10 + ui}.${20 + li}.1`,
      deviceId: `device-${u.id}-primary`,
      browser: li % 2 === 0 ? "Chrome" : "Safari",
      os: li % 2 === 0 ? "Android 14" : "iOS 17",
      location: ["Mumbai, IN", "Delhi, IN", "Bangalore, IN"][li % 3],
      status: li === 1 ? ("failed" as const) : ("success" as const),
      timestamp: new Date(Date.now() - ui * 86400000 - li * 7200000),
    }))
  );
  await db.insert(loginLogs).values(loginData).onConflictDoNothing();
  console.log("Login logs seeded:", loginData.length);

  // ── Risk Events ─────────────────────────────────────────────────────────────
  const riskEventData = allUsers.flatMap((u) => {
    const base = Number(u.riskScore);
    return Array.from({ length: 4 }, (_, ri) => ({
      userId: u.id,
      eventType: ["login_anomaly", "failed_login", "large_transaction", "geo_anomaly"][ri],
      riskDelta: [10, 5, -3, 8][ri],
      riskScoreBefore: Math.max(0, base - (ri + 1) * 5),
      riskScoreAfter:  Math.max(0, base - ri * 5),
      description: ["New device login detected", "Failed login attempt", "Transaction completed safely", "Geo anomaly resolved"][ri],
      createdAt: new Date(Date.now() - ri * 172800000),
    }));
  });
  await db.insert(riskEvents).values(riskEventData).onConflictDoNothing();
  console.log("Risk events seeded:", riskEventData.length);

  // ── Audit Logs ──────────────────────────────────────────────────────────────
  const auditData = allUsers.slice(0, 4).flatMap((u, ui) => [
    { actor: "Fraud Analyst", actorType: "admin" as const, action: "view_user",     targetUserId: u.id, details: `Viewed profile of ${u.name}`,            timestamp: new Date(Date.now() - ui * 86400000) },
    { actor: "Fraud Analyst", actorType: "admin" as const, action: "resolve_alert", targetUserId: u.id, details: `Alert resolved for user ${u.name}`,       timestamp: new Date(Date.now() - ui * 86400000 - 3600000) },
    { actor: "system",        actorType: "system" as const, action: "risk_update",   targetUserId: u.id, details: `Risk score updated to ${u.riskScore}`,    timestamp: new Date(Date.now() - ui * 86400000 - 7200000) },
  ]);
  await db.insert(auditLogs).values(auditData).onConflictDoNothing();
  console.log("Audit logs seeded:", auditData.length);

  console.log("✅ Database seeded successfully!");
}

seed().catch((e) => {
  console.error("Seed failed:", e);
  process.exit(1);
});
