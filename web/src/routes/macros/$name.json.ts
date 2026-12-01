import { createFileRoute } from "@tanstack/react-router";

import { getMacroGist } from "@/data/gists";
import { fetchGistFile } from "@/lib/github";

const kvTtlSeconds = 60 * 60;
const kvKeyPrefix = "registry:macros:v2:";

type AppRequestContext = {
  env?: Env;
};

type RouteCtx<TParams> = {
  params: TParams;
  context: AppRequestContext;
};

type CachedMacros = {
  macros: Array<unknown>;
  updatedAt?: string;
};

function getEnvFromContext(context: AppRequestContext | undefined) {
  return context?.env;
}

function buildMacrosResponse(macros: Array<unknown>, updatedAt?: string) {
  const headers = new Headers();
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "public, max-age=300");
  if (updatedAt) {
    headers.set("x-last-updated", updatedAt);
    headers.set("last-modified", updatedAt);
  }
  return new Response(JSON.stringify(macros, null, 2), {
    status: 200,
    headers,
  });
}

function parseCachedMacros(cached: string) {
  try {
    // SAFETY: cached JSON was stringified CachedMacros; shape validated via Array.isArray
    const parsed = JSON.parse(cached) as CachedMacros;
    if (Array.isArray(parsed?.macros)) {
      return {
        macros: parsed.macros,
        updatedAt: parsed.updatedAt,
      };
    }
  } catch {
    // ignore
  }

  try {
    const parsed: unknown = JSON.parse(cached);
    if (Array.isArray(parsed)) {
      // SAFETY: parsed is array from JSON; elements are unknown macros, validated by caller
      return { macros: parsed as Array<unknown>, updatedAt: undefined };
    }
  } catch {
    // ignore
  }

  return null;
}

async function readCachedMacros(env: Env | undefined, cacheKey: string) {
  if (!env?.REGISTRY_KV) {
    return null;
  }

  try {
    const cached = await env.REGISTRY_KV.get(cacheKey);
    if (!cached) {
      return null;
    }

    return parseCachedMacros(cached);
  } catch {
    return null;
  }
}

async function fetchMacrosFromGist(
  name: string,
  gistId: string,
  token: SecretsStoreSecret | undefined,
) {
  const result = await fetchGistFile(gistId, [`${name}.json`], token);
  if (!result.ok) {
    return {
      error: Response.json(
        {
          error:
            result.status === 404
              ? "Macros not found."
              : "Failed to load macros.",
        },
        { status: result.status },
      ),
    };
  }

  try {
    const payload: unknown = JSON.parse(result.content);
    if (Array.isArray(payload)) {
      // SAFETY: payload is array validated via Array.isArray; elements are unknown macro objects
      return { macros: payload as Array<unknown>, updatedAt: result.updatedAt };
    }
  } catch {
    // Fall through to the format error
  }
  return {
    error: Response.json({ error: "Invalid macros format." }, { status: 502 }),
  };
}

export const Route = createFileRoute("/macros/$name/json")({
  server: {
    handlers: {
      GET: async (ctx: RouteCtx<{ name: string }>) => {
        const { name } = ctx.params;
        const gistId = getMacroGist(name);
        if (!gistId) {
          return Response.json({ error: "Macros not found." }, { status: 404 });
        }

        const env = getEnvFromContext(ctx.context);
        const cacheKey = `${kvKeyPrefix}${name}`;
        const cached = await readCachedMacros(env, cacheKey);
        if (cached) {
          return buildMacrosResponse(cached.macros, cached.updatedAt);
        }

        const macrosResult = await fetchMacrosFromGist(
          name,
          gistId,
          env?.GITHUB_TOKEN,
        );
        if ("error" in macrosResult) {
          return macrosResult.error;
        }

        const { macros, updatedAt } = macrosResult;
        if (env?.REGISTRY_KV) {
          try {
            const cacheValue = JSON.stringify({
              macros,
              updatedAt,
            } satisfies CachedMacros);
            await env.REGISTRY_KV.put(cacheKey, cacheValue, {
              expirationTtl: kvTtlSeconds,
            });
          } catch {
            // Ignore cache write errors
          }
        }

        return buildMacrosResponse(macros, updatedAt);
      },
    },
  },
});
