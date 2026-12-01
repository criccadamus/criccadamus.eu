import { GIST_OWNER } from "@/data/gists";

interface GistApiFile {
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GistApiResponse {
  updated_at?: string;
  files?: Record<string, GistApiFile | null>;
}

export type GistFileResult =
  | { ok: true; filename: string; content: string; updatedAt?: string }
  | { ok: false; status: 404 | 502 };

function githubHeaders(token: string | undefined, accept: string) {
  const headers = new Headers({
    accept,
    "user-agent": "criccadamus.eu",
    "x-github-api-version": "2022-11-28",
  });
  if (token) {
    headers.set("authorization", `Bearer ${token}`);
  }
  return headers;
}

/** The raw CDN serves public gists without auth, so a revoked token can't break it. */
async function fetchRaw(url: string) {
  const response = await fetch(url, {
    headers: { "user-agent": "criccadamus.eu" },
  });
  return response.ok ? response : null;
}

async function fromApi(
  gist: GistApiResponse,
  filenames: Array<string>,
): Promise<GistFileResult> {
  const filename = filenames.find((name) => gist.files?.[name]);
  const file = filename ? gist.files?.[filename] : undefined;
  if (!filename || !file) {
    return { ok: false, status: 404 };
  }
  let content = file.truncated ? undefined : file.content;
  if (content === undefined && file.raw_url) {
    content = await (await fetchRaw(file.raw_url))?.text();
  }
  return content === undefined
    ? { ok: false, status: 502 }
    : { ok: true, filename, content, updatedAt: gist.updated_at };
}

async function fromRawCdn(
  gistId: string,
  filenames: Array<string>,
): Promise<GistFileResult> {
  try {
    for (const filename of filenames) {
      const raw = await fetchRaw(
        `https://gist.githubusercontent.com/${GIST_OWNER}/${gistId}/raw/${filename}`,
      );
      if (raw) {
        return {
          ok: true,
          filename,
          content: await raw.text(),
          updatedAt: raw.headers.get("last-modified") ?? undefined,
        };
      }
    }
    return { ok: false, status: 404 };
  } catch {
    return { ok: false, status: 502 };
  }
}

/**
 * Reads the first of `filenames` that exists in a public gist.
 *
 * One authenticated API call returns both the content and `updated_at`. If the
 * API refuses (rate limit, outage), the raw gist CDN is tried instead, which
 * has no `updated_at` but keeps the string available.
 */
export async function fetchGistFile(
  gistId: string,
  filenames: Array<string>,
  tokenSecret: SecretsStoreSecret | undefined,
): Promise<GistFileResult> {
  // An unreadable secret degrades to anonymous calls instead of failing.
  const token = await tokenSecret?.get().catch(() => undefined);
  try {
    const response = await fetch(`https://api.github.com/gists/${gistId}`, {
      headers: githubHeaders(token, "application/vnd.github+json"),
    });
    if (response.ok) {
      // SAFETY: GitHub's gist API returns this shape; every field is read optionally
      const gist: GistApiResponse = await response.json();
      return await fromApi(gist, filenames);
    }
    if (response.status === 404) {
      return { ok: false, status: 404 };
    }
  } catch {
    // Fall through to the raw CDN
  }
  return fromRawCdn(gistId, filenames);
}
