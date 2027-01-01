export type IndexStatus = "PENDING" | "INDEXING" | "READY" | "FAILED";

export interface AuthUser {
  id: string;
  githubId: string;
  username: string;
  email: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ConnectedRepo {
  id: string;
  githubRepoId: string;
  owner: string;
  name: string;
  fullName: string;
  defaultBranch: string;
  isPrivate: boolean;
  webhookId: string | null;
  indexStatus: IndexStatus;
  lastIndexedAt: string | null;
  createdAt: string;
  updatedAt: string;
  counts?: {
    chunks: number;
    prReviews: number;
  };
}

export interface GitHubRepoItem {
  githubRepoId: string;
  owner: string;
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  defaultBranch: string;
  isPrivate: boolean;
  stargazersCount: number;
  updatedAt: string;
  htmlUrl: string;
  connected: boolean;
  connectedRepoId: string | null;
  indexStatus: IndexStatus | null;
}

export interface HealthStatus {
  status: string;
  services: {
    postgres: string;
    redis: string;
  };
  timestamp: string;
}
