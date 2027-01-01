# RepoLens AI — 14-Day Build Roadmap

Realistic daily milestones (~1–2 focused commits/day) to build and ship **RepoLens AI**.

## Week 1: Foundation & GitHub Integration
- **Day 1 (Done):** Project scaffold, Docker Compose (`pgvector` + Redis), Express + TypeScript core, Prisma schema (`User`, `Repository`, `CodeChunk`, `PullRequestReview`, `AiUsageLog`).
- **Day 2 (Done):** GitHub OAuth login flow + JWT cookie/bearer middleware + `/api/auth/me`.
- **Day 3 (Done):** GitHub API client + `/api/repos` endpoints (list user repos, connect/disconnect repo).
- **Day 4 (Done):** React + Vite + TypeScript + Tailwind frontend scaffold + Auth & Dashboard UI.

## Week 2: Codebase Indexing & Vector Search (RAG)
- **Day 5:** BullMQ queue + Redis worker setup for async repository indexing jobs.
- **Day 6:** Repo tree fetcher + smart file filter & line-aware code chunker.
- **Day 7:** Embeddings service (Gemini/OpenAI) + `pgvector` upsert & HNSW index migration.
- **Day 8:** Semantic search endpoint + Redis caching for repeated queries.

## Week 3: Streaming RAG Chat & Automated PR Reviews
- **Day 9:** Streaming RAG Chat backend (SSE) with exact `filePath:startLine-endLine` citations.
- **Day 10:** Streaming Chat UI with clickable code citations & repo status indicators.
- **Day 11:** GitHub Webhook handler (HMAC signature verification) + PR review BullMQ job.
- **Day 12:** AI PR diff analyzer (structured JSON issues) + posting inline review comments to GitHub PRs.

## Week 4: Observability, Polish & Launch
- **Day 13:** Token cost, latency & cache-hit Observability Dashboard + Redis rate-limiting middleware.
- **Day 14:** Docker production build, GitHub Actions CI, live deployment, architecture diagram & 60-sec Demo GIF in README.
