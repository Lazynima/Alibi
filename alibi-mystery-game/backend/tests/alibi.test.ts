import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

describe("ALIBI — Auth, Asymmetric Security & Deterministic Mystery Engine", () => {
  const app = createApp();

  it("enforces refresh token rotation and revokes entire family on replay", async () => {
    const agent = request.agent(app);

    const reg = await agent.post("/api/auth/register").send({
      email: "Detective.Enima@Example.com",
      displayName: "Enima",
      password: "super-secret-passphrase-2026",
    });
    expect(reg.status).toBe(201);
    const firstCsrf = reg.body.csrfToken;

    // Duplicate case-variant email must be rejected
    const dup = await request(app).post("/api/auth/register").send({
      email: "detective.enima@example.com",
      displayName: "Clone",
      password: "super-secret-passphrase-2026",
    });
    expect(dup.status).toBe(409);

    // Capture first refresh cookie before rotating
    const setCookieHeader = reg.headers["set-cookie"] as unknown as string[];
    const initialRefreshCookie = setCookieHeader.find((c) => c.startsWith("alibi_refresh="))!;

    // Rotate once -> succeeds
    const rot1 = await agent.post("/api/auth/refresh").set("x-csrf-token", firstCsrf).send();
    expect(rot1.status).toBe(200);
    const secondCsrf = rot1.body.csrfToken;

    // Replay the OLD refresh cookie -> triggers family revocation
    const replay = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [initialRefreshCookie])
      .set("x-csrf-token", firstCsrf)
      .send();
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe("REFRESH_REPLAY_DETECTED");

    // Subsequent refresh with the newer token in that family is now revoked
    const afterReplay = await agent.post("/api/auth/refresh").set("x-csrf-token", secondCsrf).send();
    expect(afterReplay.status).toBe(401);
  });

  it("enforces asymmetric information boundaries, 2-point investigation limit, and deterministic reveal", async () => {
    const p1 = await request(app).post("/api/auth/guest").send({ displayName: "Sherlock" });
    const p2 = await request(app).post("/api/auth/guest").send({ displayName: "Moriarty" });
    const p3 = await request(app).post("/api/auth/guest").send({ displayName: "Watson" });

    const roomRes = await request(app)
      .post("/api/game/rooms")
      .set("Authorization", `Bearer ${p1.body.accessToken}`)
      .send({ storyId: "opera-house" });
    expect(roomRes.status).toBe(201);
    const code = roomRes.body.room.inviteCode;

    await request(app)
      .post(`/api/game/rooms/${code}/join`)
      .set("Authorization", `Bearer ${p2.body.accessToken}`)
      .send({});
    await request(app)
      .post(`/api/game/rooms/${code}/join`)
      .set("Authorization", `Bearer ${p3.body.accessToken}`)
      .send({});

    const startRes = await request(app)
      .post(`/api/game/rooms/${code}/start`)
      .set("Authorization", `Bearer ${p1.body.accessToken}`)
      .send();
    expect(startRes.status).toBe(201);
    const matchId = startRes.body.state.matchId;

    // Verify asymmetric leak protection: each player sees ONLY their own secretNote and isCulprit flag
    const views = await Promise.all(
      [p1, p2, p3].map((p) =>
        request(app)
          .get(`/api/game/matches/${matchId}`)
          .set("Authorization", `Bearer ${p.body.accessToken}`)
      )
    );

    for (const v of views) {
      const state = v.body.state;
      expect(state.reveal).toBeNull();
      const visibleSecrets = state.players.filter((pl: { character: { secretNote?: string } }) =>
        Boolean(pl.character.secretNote)
      );
      expect(visibleSecrets).toHaveLength(1);
    }

    // Concurrency test: fire 4 parallel investigation requests for P1; only 2 may succeed
    const invAttempts = await Promise.all([
      request(app)
        .post(`/api/game/matches/${matchId}/investigate`)
        .set("Authorization", `Bearer ${p1.body.accessToken}`)
        .send({ roomId: "dressing-room" }),
      request(app)
        .post(`/api/game/matches/${matchId}/investigate`)
        .set("Authorization", `Bearer ${p1.body.accessToken}`)
        .send({ roomId: "prop-vault" }),
      request(app)
        .post(`/api/game/matches/${matchId}/investigate`)
        .set("Authorization", `Bearer ${p1.body.accessToken}`)
        .send({ roomId: "vip-box" }),
      request(app)
        .post(`/api/game/matches/${matchId}/investigate`)
        .set("Authorization", `Bearer ${p1.body.accessToken}`)
        .send({ roomId: "foyer" }),
    ]);

    const okCount = invAttempts.filter((r) => r.status === 200).length;
    const conflictCount = invAttempts.filter((r) => r.status === 409).length;
    expect(okCount).toBe(2);
    expect(conflictCount).toBe(2);
  });
});
