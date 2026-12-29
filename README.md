# RepoLens AI

AI Codebase RAG & Automated GitHub PR Reviewer built with React, TypeScript, Node.js, Express, Prisma, PostgreSQL (`pgvector`), and Redis/BullMQ.

## Quick Start (Week 1 Setup)

```bash
# 1. Start PostgreSQL (with pgvector) and Redis
docker compose up -d

# 2. Configure environment
cd backend
cp .env.example .env

# 3. Install dependencies & push Prisma schema
npm install
npx prisma generate
npx prisma migrate dev --name init

# 4. Run API server
npm run dev
```

Verify health at `http://localhost:4000/health`.
