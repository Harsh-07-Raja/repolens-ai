import {
  CheckCircle2,
  Database,
  ExternalLink,
  GitBranch,
  GitPullRequest,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import type { AuthUser, ConnectedRepo, GitHubRepoItem, IndexStatus } from "../types";

interface DashboardPageProps {
  user: AuthUser;
  onLogout: () => void;
}

const STATUS_STYLES: Record<IndexStatus, string> = {
  READY: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  INDEXING: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  PENDING: "border-zinc-700 bg-zinc-800/70 text-zinc-300",
  FAILED: "border-red-500/30 bg-red-500/10 text-red-300",
};

export function DashboardPage({ user, onLogout }: DashboardPageProps) {
  const [connected, setConnected] = useState<ConnectedRepo[]>([]);
  const [githubRepos, setGithubRepos] = useState<GitHubRepoItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [connectedRes, githubRes] = await Promise.all([
        api.getConnectedRepos(),
        api.getGitHubRepos(1, 50),
      ]);
      setConnected(connectedRes.repositories);
      setGithubRepos(githubRes.repositories);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load repositories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConnect = async (repo: GitHubRepoItem) => {
    setBusyKey(repo.fullName);
    setError(null);
    try {
      await api.connectRepo(repo.owner, repo.name);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to connect ${repo.fullName}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleDisconnect = async (repo: ConnectedRepo) => {
    setBusyKey(repo.id);
    setError(null);
    try {
      await api.disconnectRepo(repo.id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to disconnect ${repo.fullName}`);
    } finally {
      setBusyKey(null);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await api.logout();
    } finally {
      setLoggingOut(false);
      onLogout();
    }
  };

  const stats = useMemo(() => {
    const totalChunks = connected.reduce((acc, r) => acc + (r.counts?.chunks ?? 0), 0);
    const totalReviews = connected.reduce((acc, r) => acc + (r.counts?.prReviews ?? 0), 0);
    const readyCount = connected.filter((r) => r.indexStatus === "READY").length;
    return { totalChunks, totalReviews, readyCount };
  }, [connected]);

  const filteredGitHubRepos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return githubRepos;
    return githubRepos.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        (r.description?.toLowerCase().includes(q) ?? false) ||
        (r.language?.toLowerCase().includes(q) ?? false),
    );
  }, [githubRepos, search]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-10 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-white">
              RepoLens <span className="text-indigo-400">AI</span>
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.username}
                  className="h-7 w-7 rounded-full border border-zinc-700"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-800 text-xs font-medium text-zinc-300">
                  {user.username.slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="hidden text-sm text-zinc-300 sm:inline">@{user.username}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white disabled:opacity-50"
            >
              {loggingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Repositories</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Connect repositories to index code chunks into pgvector and enable PR reviews.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800 disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <section className="mt-6 grid gap-4 sm:grid-cols-4">
          <StatCard icon={Database} label="Connected Repos" value={connected.length} />
          <StatCard icon={CheckCircle2} label="Indexed & Ready" value={stats.readyCount} />
          <StatCard icon={Layers} label="Vector Chunks" value={stats.totalChunks} />
          <StatCard icon={GitPullRequest} label="PR Reviews" value={stats.totalReviews} />
        </section>

        {error && (
          <div className="mt-6 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Connected in RepoLens
          </h2>

          {loading ? (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 text-sm text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading connected repositories...
            </div>
          ) : connected.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 p-8 text-center">
              <p className="text-sm font-medium text-zinc-300">No repositories connected yet</p>
              <p className="mt-1 text-xs text-zinc-500">
                Select any repository from your GitHub list below to get started.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {connected.map((repo) => (
                <article
                  key={repo.id}
                  className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="truncate text-sm font-semibold text-white">
                            {repo.fullName}
                          </h3>
                          {repo.isPrivate && <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />}
                        </div>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
                          <GitBranch className="h-3 w-3" />
                          {repo.defaultBranch}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLES[repo.indexStatus]}`}
                      >
                        {repo.indexStatus}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-4 text-xs text-zinc-400">
                      <span>{repo.counts?.chunks ?? 0} chunks</span>
                      <span>{repo.counts?.prReviews ?? 0} PR reviews</span>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-zinc-800/80 pt-3">
                    <span className="text-[11px] text-zinc-500">
                      {repo.lastIndexedAt
                        ? `Indexed ${new Date(repo.lastIndexedAt).toLocaleDateString()}`
                        : "Indexing worker coming in Week 2"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDisconnect(repo)}
                      disabled={busyKey === repo.id}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-400 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
                    >
                      {busyKey === repo.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-10">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
              Your GitHub Repositories
            </h2>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by name or language..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
            {loading ? (
              <div className="flex items-center gap-2 p-6 text-sm text-zinc-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                Fetching repositories from GitHub...
              </div>
            ) : filteredGitHubRepos.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-500">
                No matching GitHub repositories found.
              </div>
            ) : (
              <ul className="divide-y divide-zinc-800/80">
                {filteredGitHubRepos.map((repo) => (
                  <li
                    key={repo.githubRepoId}
                    className="flex flex-col justify-between gap-3 px-5 py-4 transition hover:bg-zinc-900/80 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <a
                          href={repo.htmlUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 truncate text-sm font-medium text-white hover:text-indigo-300"
                        >
                          {repo.fullName}
                          <ExternalLink className="h-3 w-3 text-zinc-500" />
                        </a>
                        {repo.isPrivate && (
                          <span className="rounded border border-zinc-700 px-1.5 py-0.5 text-[10px] text-zinc-400">
                            Private
                          </span>
                        )}
                      </div>
                      {repo.description && (
                        <p className="mt-1 truncate text-xs text-zinc-400">{repo.description}</p>
                      )}
                      <div className="mt-1.5 flex items-center gap-3 text-[11px] text-zinc-500">
                        {repo.language && <span>{repo.language}</span>}
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3" />
                          {repo.stargazersCount}
                        </span>
                        <span>Updated {new Date(repo.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {repo.connected ? (
                      <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 sm:self-auto">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Connected
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleConnect(repo)}
                        disabled={busyKey === repo.fullName}
                        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-400 disabled:opacity-50 sm:self-auto"
                      >
                        {busyKey === repo.fullName ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                        Connect
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

interface StatCardProps {
  icon: typeof Database;
  label: string;
  value: number;
}

function StatCard({ icon: Icon, label, value }: StatCardProps) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
      <div className="flex items-center justify-between text-zinc-400">
        <span className="text-xs font-medium">{label}</span>
        <Icon className="h-4 w-4 text-indigo-400" />
      </div>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}
