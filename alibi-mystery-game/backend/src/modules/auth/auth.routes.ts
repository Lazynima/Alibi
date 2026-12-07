import { Router, Response } from "express";
import crypto from "node:crypto";
import { z } from "zod";
import { env } from "../../config/env.js";
import { AuthenticatedRequest, requireAuth } from "../../middleware/auth.middleware.js";
import {
  generateOpaqueToken,
  getRefreshExpiryDate,
  hashPassword,
  hashRefreshToken,
  normalizeEmail,
  signAccessToken,
  verifyPassword,
} from "./auth.service.js";

interface StoredUser {
  id: string;
  emailNormalized: string | null;
  displayName: string;
  passwordHash: string | null;
  isGuest: boolean;
  avatarSeed: string;
  detectiveRating: number;
  culpritRating: number;
}

interface StoredRefreshRecord {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  usedAt: Date | null;
  revokedAt: Date | null;
  expiresAt: Date;
}

const usersById = new Map<string, StoredUser>();
const usersByEmail = new Map<string, StoredUser>();
const refreshRecordsByHash = new Map<string, StoredRefreshRecord>();

const RegisterSchema = z.object({
  email: z.string().email().max(120),
  displayName: z.string().min(2).max(50),
  password: z.string().min(12).max(128),
  avatarSeed: z.string().max(32).optional(),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(128),
});

const GuestSchema = z.object({
  displayName: z.string().min(2).max(30),
  avatarSeed: z.string().max(32).optional(),
});

function setSessionCookies(res: Response, rawRefreshToken: string, csrfToken: string) {
  const isProd = env.NODE_ENV === "production";
  res.cookie("alibi_refresh", rawRefreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.cookie("alibi_csrf", csrfToken, {
    httpOnly: false,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

async function issueSessionTokens(res: Response, user: StoredUser) {
  const accessToken = await signAccessToken({
    sub: user.id,
    displayName: user.displayName,
    isGuest: user.isGuest,
  });
  const rawRefresh = generateOpaqueToken();
  const csrfToken = generateOpaqueToken();
  const familyId = crypto.randomUUID();

  refreshRecordsByHash.set(hashRefreshToken(rawRefresh), {
    id: crypto.randomUUID(),
    userId: user.id,
    tokenHash: hashRefreshToken(rawRefresh),
    familyId,
    usedAt: null,
    revokedAt: null,
    expiresAt: getRefreshExpiryDate(),
  });

  setSessionCookies(res, rawRefresh, csrfToken);
  return { accessToken, csrfToken };
}

export function createAuthRouter(): Router {
  const router = Router();

  // 1-Click Guest Session for fast Discord/friend lobby joins
  router.post("/guest", async (req, res) => {
    const parsed = GuestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT", details: parsed.error.flatten() } });
      return;
    }

    const user: StoredUser = {
      id: crypto.randomUUID(),
      emailNormalized: null,
      displayName: parsed.data.displayName.trim(),
      passwordHash: null,
      isGuest: true,
      avatarSeed: parsed.data.avatarSeed ?? `detective-${crypto.randomInt(1, 7)}`,
      detectiveRating: 1000,
      culpritRating: 1000,
    };

    usersById.set(user.id, user);
    const { accessToken, csrfToken } = await issueSessionTokens(res, user);
    res.status(201).json({
      accessToken,
      csrfToken,
      user: {
        id: user.id,
        displayName: user.displayName,
        isGuest: user.isGuest,
        avatarSeed: user.avatarSeed,
        detectiveRating: user.detectiveRating,
        culpritRating: user.culpritRating,
      },
    });
  });

  router.post("/register", async (req, res) => {
    const parsed = RegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT", details: parsed.error.flatten() } });
      return;
    }

    const emailNormalized = normalizeEmail(parsed.data.email);
    if (usersByEmail.has(emailNormalized)) {
      res.status(409).json({ error: { code: "EMAIL_TAKEN", message: "An account with this email already exists." } });
      return;
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user: StoredUser = {
      id: crypto.randomUUID(),
      emailNormalized,
      displayName: parsed.data.displayName.trim(),
      passwordHash,
      isGuest: false,
      avatarSeed: parsed.data.avatarSeed ?? "detective-1",
      detectiveRating: 1000,
      culpritRating: 1000,
    };

    usersById.set(user.id, user);
    usersByEmail.set(emailNormalized, user);

    const { accessToken, csrfToken } = await issueSessionTokens(res, user);
    res.status(201).json({
      accessToken,
      csrfToken,
      user: {
        id: user.id,
        email: emailNormalized,
        displayName: user.displayName,
        isGuest: false,
        avatarSeed: user.avatarSeed,
        detectiveRating: user.detectiveRating,
        culpritRating: user.culpritRating,
      },
    });
  });

  router.post("/login", async (req, res) => {
    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: { code: "INVALID_INPUT" } });
      return;
    }

    const emailNormalized = normalizeEmail(parsed.data.email);
    const user = usersByEmail.get(emailNormalized);
    if (!user || !user.passwordHash) {
      res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Invalid email or password." } });
      return;
    }

    const valid = await verifyPassword(user.passwordHash, parsed.data.password);
    if (!valid) {
      res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Invalid email or password." } });
      return;
    }

    const { accessToken, csrfToken } = await issueSessionTokens(res, user);
    res.json({
      accessToken,
      csrfToken,
      user: {
        id: user.id,
        email: emailNormalized,
        displayName: user.displayName,
        isGuest: false,
        avatarSeed: user.avatarSeed,
        detectiveRating: user.detectiveRating,
        culpritRating: user.culpritRating,
      },
    });
  });

  // Atomic Refresh Rotation + Replay Revocation
  router.post("/refresh", async (req, res) => {
    const rawRefresh = req.cookies?.alibi_refresh as string | undefined;
    const csrfCookie = req.cookies?.alibi_csrf as string | undefined;
    const csrfHeader = req.headers["x-csrf-token"] as string | undefined;

    if (!rawRefresh || !csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
      res.status(401).json({ error: { code: "CSRF_OR_COOKIE_INVALID" } });
      return;
    }

    const tokenHash = hashRefreshToken(rawRefresh);
    const record = refreshRecordsByHash.get(tokenHash);
    if (!record || record.revokedAt || record.expiresAt < new Date()) {
      res.status(401).json({ error: { code: "REFRESH_REVOKED_OR_EXPIRED" } });
      return;
    }

    // Replay detection: revoke entire token family if already used
    if (record.usedAt) {
      for (const item of refreshRecordsByHash.values()) {
        if (item.familyId === record.familyId) {
          item.revokedAt = new Date();
        }
      }
      res.status(401).json({ error: { code: "REFRESH_REPLAY_DETECTED" } });
      return;
    }

    const user = usersById.get(record.userId);
    if (!user) {
      res.status(401).json({ error: { code: "USER_NOT_FOUND" } });
      return;
    }

    record.usedAt = new Date();
    const nextRawRefresh = generateOpaqueToken();
    const nextCsrf = generateOpaqueToken();
    refreshRecordsByHash.set(hashRefreshToken(nextRawRefresh), {
      id: crypto.randomUUID(),
      userId: user.id,
      tokenHash: hashRefreshToken(nextRawRefresh),
      familyId: record.familyId,
      usedAt: null,
      revokedAt: null,
      expiresAt: getRefreshExpiryDate(),
    });

    const accessToken = await signAccessToken({
      sub: user.id,
      displayName: user.displayName,
      isGuest: user.isGuest,
    });
    setSessionCookies(res, nextRawRefresh, nextCsrf);
    res.json({ accessToken, csrfToken: nextCsrf });
  });

  router.post("/logout", (req, res) => {
    const rawRefresh = req.cookies?.alibi_refresh as string | undefined;
    if (rawRefresh) {
      const record = refreshRecordsByHash.get(hashRefreshToken(rawRefresh));
      if (record) {
        for (const item of refreshRecordsByHash.values()) {
          if (item.familyId === record.familyId) {
            item.revokedAt = new Date();
          }
        }
      }
    }
    res.clearCookie("alibi_refresh", { path: "/api/auth" });
    res.clearCookie("alibi_csrf", { path: "/" });
    res.json({ ok: true });
  });

  router.get("/me", requireAuth, (req: AuthenticatedRequest, res) => {
    const user = usersById.get(req.user!.sub);
    if (!user) {
      res.status(404).json({ error: { code: "USER_NOT_FOUND" } });
      return;
    }
    res.json({
      user: {
        id: user.id,
        email: user.emailNormalized,
        displayName: user.displayName,
        isGuest: user.isGuest,
        avatarSeed: user.avatarSeed,
        detectiveRating: user.detectiveRating,
        culpritRating: user.culpritRating,
      },
    });
  });

  return router;
}
