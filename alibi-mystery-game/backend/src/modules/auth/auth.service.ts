import { hash, verify } from "@node-rs/argon2";
import { SignJWT, jwtVerify } from "jose";
import crypto from "node:crypto";
import { env } from "../../config/env.js";

const ACCESS_TTL_SECONDS = 15 * 60; // 15 minutes
const REFRESH_TTL_DAYS = 7;

const accessSecretKey = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const refreshSecretKey = new TextEncoder().encode(env.JWT_REFRESH_SECRET);

export interface AccessTokenClaims {
  sub: string;
  displayName: string;
  isGuest: boolean;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  // SRS-grade Argon2id parameters (19 MiB memory, 2 iterations, 1 parallelism)
  return hash(plainPassword, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPassword(passwordHash: string, plainPassword: string): Promise<boolean> {
  return verify(passwordHash, plainPassword);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export async function signAccessToken(claims: AccessTokenClaims): Promise<string> {
  return new SignJWT({
    displayName: claims.displayName,
    isGuest: claims.isGuest,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuer("alibi-server")
    .setAudience("alibi-client")
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(accessSecretKey);
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims> {
  const { payload } = await jwtVerify(token, accessSecretKey, {
    algorithms: ["HS256"],
    issuer: "alibi-server",
    audience: "alibi-client",
  });

  if (!payload.sub || typeof payload.displayName !== "string") {
    throw new Error("Invalid access token payload");
  }

  return {
    sub: payload.sub,
    displayName: payload.displayName,
    isGuest: Boolean(payload.isGuest),
  };
}

export async function signRefreshJwt(userId: string, familyId: string, rawSecret: string): Promise<string> {
  return new SignJWT({ familyId, jti: rawSecret })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer("alibi-server")
    .setAudience("alibi-refresh")
    .setIssuedAt()
    .setExpirationTime(`${REFRESH_TTL_DAYS}d`)
    .sign(refreshSecretKey);
}

export function getRefreshExpiryDate(): Date {
  return new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);
}
