import jwt from "jsonwebtoken";

const SECRET = process.env.SESSION_SECRET ?? "fraudshield-secret-key";

export interface UserTokenPayload {
  userId: number;
  email: string;
  type: "user";
}

export interface AdminTokenPayload {
  adminId: number;
  email: string;
  type: "admin";
}

export type TokenPayload = UserTokenPayload | AdminTokenPayload;

export function signUserToken(payload: Omit<UserTokenPayload, "type">): string {
  return jwt.sign({ ...payload, type: "user" }, SECRET, { expiresIn: "7d" });
}

export function signAdminToken(payload: Omit<AdminTokenPayload, "type">): string {
  return jwt.sign({ ...payload, type: "admin" }, SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, SECRET) as TokenPayload;
  } catch {
    return null;
  }
}
