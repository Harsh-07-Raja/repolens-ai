import crypto from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { prisma, redis } from "../../lib/db.js";
import { requireAuth } from "./auth.middleware.js";
import { buildGitHubAuthUrl, exchangeCodeForToken, fetchGitHubProfile } from "./github.service.js";
import { AUTH_COOKIE_NAME, authCookieOptions, signAuthToken } from "./jwt.js";

const OAUTH_STATE_TTL_SECONDS = 600;
const OAUTH_STATE_PREFIX = "oauth:state:";

const callbackQuerySchema = z.object({
  code: z.string().min(1),
  state: z.string().min(16),
});

export const authRouter = Router();

authRouter.get("/github", async (_req, res) => {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    res.status(503).json({
      error: "GitHub OAuth is not configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.",
    });
    return;
  }

  const state = crypto.randomBytes(24).toString("hex");
  await redis.set(`${OAUTH_STATE_PREFIX}${state}`, "1", "EX", OAUTH_STATE_TTL_SECONDS);

  res.redirect(buildGitHubAuthUrl(state));
});

authRouter.get("/github/callback", async (req, res) => {
  const parsed = callbackQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid OAuth code/state" });
    return;
  }

  const { code, state } = parsed.data;
  const storedState = await redis.getdel(`${OAUTH_STATE_PREFIX}${state}`);
  if (!storedState) {
    res.status(400).json({ error: "Invalid or expired OAuth state" });
    return;
  }

  try {
    const githubAccessToken = await exchangeCodeForToken(code);
    const profile = await fetchGitHubProfile(githubAccessToken);

    const user = await prisma.user.upsert({
      where: { githubId: profile.githubId },
      update: {
        username: profile.username,
        email: profile.email,
        avatarUrl: profile.avatarUrl,
        githubAccessToken,
      },
      create: {
        githubId: profile.githubId,
        username: profile.username,
        email: profile.email,
        avatarUrl: profile.avatarUrl,
        githubAccessToken,
      },
    });

    const token = signAuthToken({
      userId: user.id,
      githubId: user.githubId,
      username: user.username,
    });

    res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions);

    if (req.headers.accept?.includes("application/json")) {
      res.json({
        token,
        user: {
          id: user.id,
          githubId: user.githubId,
          username: user.username,
          email: user.email,
          avatarUrl: user.avatarUrl,
        },
      });
      return;
    }

    res.redirect(`${env.FRONTEND_URL}/dashboard`);
  } catch (err) {
    console.error("GitHub OAuth callback error:", err);
    res.status(502).json({
      error: err instanceof Error ? err.message : "GitHub authentication failed",
    });
  }
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      githubId: true,
      username: true,
      email: true,
      avatarUrl: true,
      createdAt: true,
    },
  });

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({ user });
});

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: authCookieOptions.httpOnly,
    sameSite: authCookieOptions.sameSite,
    secure: authCookieOptions.secure,
    path: authCookieOptions.path,
  });
  res.json({ ok: true });
});
