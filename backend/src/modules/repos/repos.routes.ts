import type { Repository } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/db.js";
import { requireAuth } from "../auth/auth.middleware.js";
import {
  fetchGitHubRepo,
  GitHubApiError,
  listUserGitHubRepos,
} from "./github-repos.service.js";

const listGitHubQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(30),
});

const connectRepoBodySchema = z.object({
  owner: z.string().trim().min(1).max(100),
  name: z.string().trim().min(1).max(100),
});

function serializeRepo(
  repo: Repository & { _count?: { chunks: number; prReviews: number } },
) {
  return {
    id: repo.id,
    githubRepoId: repo.githubRepoId.toString(),
    owner: repo.owner,
    name: repo.name,
    fullName: repo.fullName,
    defaultBranch: repo.defaultBranch,
    isPrivate: repo.isPrivate,
    webhookId: repo.webhookId ? repo.webhookId.toString() : null,
    indexStatus: repo.indexStatus,
    lastIndexedAt: repo.lastIndexedAt,
    createdAt: repo.createdAt,
    updatedAt: repo.updatedAt,
    ...(repo._count ? { counts: repo._count } : {}),
  };
}

export const reposRouter = Router();

reposRouter.use(requireAuth);

// GET /api/repos/github — list user's GitHub repositories with connection status
reposRouter.get("/github", async (req, res) => {
  const parsed = listGitHubQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid pagination parameters" });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: { githubAccessToken: true },
  });

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  try {
    const [githubRepos, connectedRepos] = await Promise.all([
      listUserGitHubRepos(user.githubAccessToken, parsed.data),
      prisma.repository.findMany({
        where: { userId: req.user!.userId },
        select: { id: true, githubRepoId: true, indexStatus: true },
      }),
    ]);

    const connectedMap = new Map(
      connectedRepos.map((r) => [r.githubRepoId.toString(), r]),
    );

    const repositories = githubRepos.map((repo) => {
      const existing = connectedMap.get(repo.githubRepoId);
      return {
        ...repo,
        connected: Boolean(existing),
        connectedRepoId: existing?.id ?? null,
        indexStatus: existing?.indexStatus ?? null,
      };
    });

    res.json({
      page: parsed.data.page,
      perPage: parsed.data.perPage,
      repositories,
    });
  } catch (err) {
    if (err instanceof GitHubApiError) {
      const status = err.status === 401 ? 401 : 502;
      res.status(status).json({ error: err.message });
      return;
    }
    console.error("Failed to list GitHub repos:", err);
    res.status(500).json({ error: "Failed to list GitHub repositories" });
  }
});

// GET /api/repos — list repositories connected in RepoLens
reposRouter.get("/", async (req, res) => {
  const repos = await prisma.repository.findMany({
    where: { userId: req.user!.userId },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: {
        select: { chunks: true, prReviews: true },
      },
    },
  });

  res.json({ repositories: repos.map(serializeRepo) });
});

// POST /api/repos/connect — connect a GitHub repository to RepoLens
reposRouter.post("/connect", async (req, res) => {
  const parsed = connectRepoBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid request body",
      details: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: { githubAccessToken: true },
  });

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  try {
    const ghRepo = await fetchGitHubRepo(
      user.githubAccessToken,
      parsed.data.owner,
      parsed.data.name,
    );
    const githubRepoId = BigInt(ghRepo.githubRepoId);

    const existing = await prisma.repository.findUnique({
      where: { githubRepoId },
    });

    if (existing && existing.userId !== req.user!.userId) {
      res.status(409).json({ error: "Repository is already connected by another user" });
      return;
    }

    const repo = existing
      ? await prisma.repository.update({
          where: { id: existing.id },
          data: {
            owner: ghRepo.owner,
            name: ghRepo.name,
            fullName: ghRepo.fullName,
            defaultBranch: ghRepo.defaultBranch,
            isPrivate: ghRepo.isPrivate,
          },
        })
      : await prisma.repository.create({
          data: {
            githubRepoId,
            owner: ghRepo.owner,
            name: ghRepo.name,
            fullName: ghRepo.fullName,
            defaultBranch: ghRepo.defaultBranch,
            isPrivate: ghRepo.isPrivate,
            userId: req.user!.userId,
          },
        });

    res.status(existing ? 200 : 201).json({ repository: serializeRepo(repo) });
  } catch (err) {
    if (err instanceof GitHubApiError) {
      const status = err.status === 404 ? 404 : err.status === 401 ? 401 : 502;
      res.status(status).json({ error: err.message });
      return;
    }
    console.error("Failed to connect repo:", err);
    res.status(500).json({ error: "Failed to connect repository" });
  }
});

// DELETE /api/repos/:id — disconnect a repository (cascades chunks & reviews)
reposRouter.delete("/:id", async (req, res) => {
  const repoId = req.params.id;
  const existing = await prisma.repository.findFirst({
    where: { id: repoId, userId: req.user!.userId },
    select: { id: true },
  });

  if (!existing) {
    res.status(404).json({ error: "Repository not found" });
    return;
  }

  await prisma.repository.delete({ where: { id: existing.id } });
  res.json({ ok: true, id: existing.id });
});
