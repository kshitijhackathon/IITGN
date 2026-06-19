import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../lib/jwt";

export function requireUserAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload || payload.type !== "user") {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  (req as any).userId = (payload as any).userId;
  (req as any).userEmail = (payload as any).email;
  next();
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.slice(7);
  const payload = verifyToken(token);
  if (!payload || payload.type !== "admin") {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  (req as any).adminId = (payload as any).adminId;
  (req as any).adminEmail = (payload as any).email;
  next();
}
