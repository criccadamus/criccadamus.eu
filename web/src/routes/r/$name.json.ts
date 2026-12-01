import { createFileRoute } from "@tanstack/react-router";

import { GIST_OWNER, getProfileGist } from "@/data/gists";
import { allProfiles } from "@/data/profiles";
import type { Profile } from "@/data/profiles";
import { fetchGistFile } from "@/lib/github";

const registrySchemaUrl = "https://ui.shadcn.com/schema/registry-item.json";
const fileType = "registry:file";
const kvTtlSeconds = 60 * 60;
const kvKeyPrefix = "registry:profile:v2:";

type AppRequestContext = {
  env?: Env;
};

type RouteCtx<TParams> = {
  params: TParams;
  context: AppRequestContext;
};

function getEnvFromContext(context: AppRequestContext | undefined) {
  return context?.env;
}

type CachedProfile = {
  content: string;
  updatedAt?: string;
};

function buildProfilePayload(
  profile: Profile,
  content: string,
  filename: string,
) {
  return {
    $schema: registrySchemaUrl,
    name: profile.name,
    type: fileType,
    title: profile.title,
    description: profile.description,
    files: [
      {
        path: filename,
        content,
        type: fileType,
        target: `~/${profile.name}.txt`,
      },
    ],
  };
}

function buildProfileResponse(
  profile: Profile,
  content: string,
  filename: string,
  updatedAt?: string,
) {
  const payload = buildProfilePayload(profile, content, filename);
  const headers = new Headers();
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "public, max-age=300");
  if (updatedAt) {
    headers.set("x-last-updated", updatedAt);
    headers.set("last-modified", updatedAt);
  }
  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers,
  });
}

function parseCachedProfile(cached: string): CachedProfile | null {
  try {
    const parsed: unknown = JSON.parse(cached);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("content" in parsed) ||
      typeof parsed.content !== "string"
    ) {
      return null;
    }
    return {
      content: parsed.content,
      updatedAt:
        "updatedAt" in parsed && typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : undefined,
    };
  } catch {
    return null;
  }
}

async function readCachedProfile(env: Env | undefined, cacheKey: string) {
  if (!env?.REGISTRY_KV) {
    return null;
  }

  try {
    const cached = await env.REGISTRY_KV.get(cacheKey);
    if (!cached) {
      return null;
    }
    return parseCachedProfile(cached);
  } catch {
    return null;
  }
}

async function fetchProfileContent(
  gistId: string,
  filename: string,
  token: SecretsStoreSecret | undefined,
) {
  const result = await fetchGistFile(gistId, [filename], token);
  if (!result.ok) {
    return {
      error: Response.json(
        {
          error:
            result.status === 404
              ? "Profile content not found."
              : "Failed to load profile content.",
        },
        { status: result.status },
      ),
    };
  }
  return { content: result.content, updatedAt: result.updatedAt };
}

function findProfileByName(name: string) {
  return allProfiles.find((profile) => profile.name === name) ?? null;
}

export const Route = createFileRoute("/r/$name/json")({
  server: {
    handlers: {
      GET: async (ctx: RouteCtx<{ name: string }>) => {
        const { params } = ctx;
        if (!GIST_OWNER) {
          return Response.json(
            { error: "Registry gist is not configured." },
            { status: 500 },
          );
        }

        const profile = findProfileByName(params.name);
        if (!profile) {
          return Response.json(
            { error: "Profile not found." },
            { status: 404 },
          );
        }

        const env = getEnvFromContext(ctx.context);
        const cacheKey = `${kvKeyPrefix}${profile.name}`;
        const filename = `${profile.name}.txt`;

        const cached = await readCachedProfile(env, cacheKey);
        if (cached) {
          return buildProfileResponse(
            profile,
            cached.content,
            filename,
            cached.updatedAt,
          );
        }

        const gistId = getProfileGist(profile.name);
        if (!gistId) {
          return Response.json(
            { error: "Profile gist not found." },
            { status: 404 },
          );
        }

        const profileResult = await fetchProfileContent(
          gistId,
          filename,
          env?.GITHUB_TOKEN,
        );
        if ("error" in profileResult) {
          return profileResult.error;
        }

        const { content, updatedAt } = profileResult;
        if (env?.REGISTRY_KV) {
          try {
            const cacheValue = JSON.stringify({
              content,
              updatedAt,
            } satisfies CachedProfile);
            await env.REGISTRY_KV.put(cacheKey, cacheValue, {
              expirationTtl: kvTtlSeconds,
            });
          } catch {
            // Ignore cache write errors
          }
        }

        return buildProfileResponse(profile, content, filename, updatedAt);
      },
    },
  },
});
