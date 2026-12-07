import { NextFunction, Request, Response } from "express";
import { AccessTokenClaims, verifyAccessToken } from "../modules/auth/auth.service.js";

export interface AuthenticatedRequest extends Request {
  user?: AccessTokenClaims;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Missing bearer token" } });
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  try {
    req.user = await verifyAccessToken(token);
    next();
  } catch {
    res.status(401).json({ error: { code: "TOKEN_INVALID", message: "Access token expired or invalid" } });
  }
}
