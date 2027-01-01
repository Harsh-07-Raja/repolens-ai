import { ArrowRight, Code2, GitPullRequest, Github, ShieldCheck, Sparkles } from "lucide-react";
import { githubLoginUrl } from "../lib/api";

const HIGHLIGHTS = [
  {
    icon: Code2,
    title: "Codebase RAG with Citations",
    description: "Semantic search over pgvector embeddings with exact file paths and line ranges.",
  },
  {
    icon: GitPullRequest,
    title: "Automated PR Reviews",
    description: "Webhook-driven background workers that post inline bug and security findings.",
  },
  {
    icon: ShieldCheck,
    title: "Usage & Latency Tracking",
    description: "Per-query token counts, response latency, and Redis cache-hit observability.",
  },
];

interface LoginPageProps {
  error?: string | null;
}

export function LoginPage({ error }: LoginPageProps) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-zinc-950 px-6 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.16),transparent_60%)]" />

      <div className="relative w-full max-w-4xl">
        <div className="mx-auto max-w-xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI Codebase RAG &amp; PR Review Platform
          </div>

          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            RepoLens <span className="text-indigo-400">AI</span>
          </h1>
          <p className="mt-4 text-base text-zinc-400 sm:text-lg">
            Connect your GitHub repositories to index source code into pgvector, chat with exact
            line citations, and automate pull request reviews.
          </p>

          {error && (
            <div className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className="mt-8 flex justify-center">
            <a
              href={githubLoginUrl}
              className="group inline-flex items-center gap-2.5 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-indigo-500/10 transition hover:bg-zinc-200"
            >
              <Github className="h-4.5 w-4.5" />
              Continue with GitHub
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5 backdrop-blur-sm"
            >
              <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-indigo-400">
                <Icon className="h-4.5 w-4.5" />
              </div>
              <h2 className="text-sm font-medium text-zinc-100">{title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
