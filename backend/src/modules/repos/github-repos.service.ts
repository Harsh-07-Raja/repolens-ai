export interface GitHubRepoSummary {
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
}

interface RawGitHubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  description: string | null;
  language: string | null;
  default_branch: string;
  stargazers_count: number;
  updated_at: string;
  owner: {
    login: string;
  };
}

export class GitHubApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "GitHubApiError";
  }
}

function githubHeaders(accessToken: string): Record<string, string> {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${accessToken}`,
    "User-Agent": "RepoLens-AI",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function mapRawRepo(raw: RawGitHubRepo): GitHubRepoSummary {
  return {
    githubRepoId: String(raw.id),
    owner: raw.owner.login,
    name: raw.name,
    fullName: raw.full_name,
    description: raw.description,
    language: raw.language,
    defaultBranch: raw.default_branch,
    isPrivate: raw.private,
    stargazersCount: raw.stargazers_count,
    updatedAt: raw.updated_at,
    htmlUrl: raw.html_url,
  };
}

export async function listUserGitHubRepos(
  accessToken: string,
  opts: { page?: number; perPage?: number } = {},
): Promise<GitHubRepoSummary[]> {
  const page = opts.page ?? 1;
  const perPage = opts.perPage ?? 30;
  const params = new URLSearchParams({
    sort: "updated",
    direction: "desc",
    affiliation: "owner,collaborator,organization_member",
    page: String(page),
    per_page: String(perPage),
  });

  const res = await fetch(`https://api.github.com/user/repos?${params.toString()}`, {
    headers: githubHeaders(accessToken),
  });

  if (!res.ok) {
    throw new GitHubApiError(`GitHub repos fetch failed (${res.status})`, res.status);
  }

  const data = (await res.json()) as RawGitHubRepo[];
  return data.map(mapRawRepo);
}

export async function fetchGitHubRepo(
  accessToken: string,
  owner: string,
  name: string,
): Promise<GitHubRepoSummary> {
  const res = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
    { headers: githubHeaders(accessToken) },
  );

  if (!res.ok) {
    throw new GitHubApiError(`GitHub repo ${owner}/${name} lookup failed (${res.status})`, res.status);
  }

  const data = (await res.json()) as RawGitHubRepo;
  return mapRawRepo(data);
}
