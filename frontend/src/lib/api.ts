import type { AuthUser, ConnectedRepo, GitHubRepoItem, HealthStatus } from "../types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string; message?: string };
      message = body.error || body.message || message;
    } catch {
      // Response was not JSON; keep fallback status message.
    }
    throw new ApiError(message, res.status);
  }

  return (await res.json()) as T;
}

export const githubLoginUrl = `${API_BASE}/api/auth/github`;

export const api = {
  getHealth: () => request<HealthStatus>("/health"),

  getMe: () => request<{ user: AuthUser }>("/api/auth/me"),

  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  getConnectedRepos: () => request<{ repositories: ConnectedRepo[] }>("/api/repos"),

  getGitHubRepos: (page = 1, perPage = 30) =>
    request<{ page: number; perPage: number; repositories: GitHubRepoItem[] }>(
      `/api/repos/github?page=${page}&perPage=${perPage}`,
    ),

  connectRepo: (owner: string, name: string) =>
    request<{ repository: ConnectedRepo }>("/api/repos/connect", {
      method: "POST",
      body: JSON.stringify({ owner, name }),
    }),

  disconnectRepo: (id: string) =>
    request<{ ok: boolean; id: string }>(`/api/repos/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};
