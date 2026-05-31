import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface AdminRequest extends Request {
  admin?: { username: string };
}

export function adminAuth(req: AdminRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "No autorizado" });
    return;
  }
  const token = authHeader.slice(7);
  try {
    const secret = process.env.SESSION_SECRET ?? "crew-secret";
    const payload = jwt.verify(token, secret) as { username: string };
    req.admin = { username: payload.username };
    next();
  } catch {
    res.status(401).json({ error: "Token inválido o expirado" });
  }
}
