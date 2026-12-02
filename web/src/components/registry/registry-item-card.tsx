import { IconCheck, IconCopy } from "@tabler/icons-react";
import { useState, useEffect } from "react";

import { RegistryMediaCarousel } from "@/components/registry/registry-media-carousel";
import { Button } from "@/components/ui/button";
import { getProfileGist } from "@/data/gists";
import type { Profile } from "@/data/profiles";
import { cn } from "@/lib/utils";

const COPIED_RESET_MS = 1600;

interface RegistryItemCardProps {
  profile: Profile;
  accentColor: string;
}

interface RegistryJsonFile {
  path: string;
  content: string;
  type: string;
}

interface RegistryJson {
  files: Array<RegistryJsonFile>;
}

const PROFILE_CACHE_TTL_MS = 5 * 60 * 1000;

function profileCacheKeys(name: string) {
  const base = `registry:profile:v3:${name}`;
  return { content: base, ts: `${base}:ts`, updatedAt: `${base}:updatedAt` };
}

function readFreshProfileCache(
  name: string,
): { content: string; updatedAt: string | null } | null {
  try {
    const keys = profileCacheKeys(name);
    const content = localStorage.getItem(keys.content);
    const cachedAt = Number(localStorage.getItem(keys.ts));
    if (
      !content ||
      !Number.isFinite(cachedAt) ||
      Date.now() - cachedAt >= PROFILE_CACHE_TTL_MS
    ) {
      return null;
    }
    return { content, updatedAt: localStorage.getItem(keys.updatedAt) };
  } catch {
    // Ignore localStorage errors and fall back to network
    return null;
  }
}

export function RegistryItemCard({
  profile,
  accentColor,
}: RegistryItemCardProps) {
  const { name, title, description, media } = profile;
  const isPublished = getProfileGist(name) !== undefined;
  const [profileString, setProfileString] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return undefined;
    }
    const timeout = setTimeout(() => setCopied(false), COPIED_RESET_MS);
    return () => clearTimeout(timeout);
  }, [copied]);

  useEffect(() => {
    if (!isPublished) {
      return;
    }
    const storeUpdatedAt = (value: string | null) => {
      if (!value) {
        return;
      }
      setLastUpdated(value);
      try {
        localStorage.setItem(profileCacheKeys(name).updatedAt, value);
      } catch {
        // Ignore localStorage write errors
      }
    };

    const refreshUpdatedAt = async () => {
      try {
        const res = await fetch(`/r/${name}.json`, { cache: "no-store" });
        const updatedAt =
          res.headers.get("x-last-updated") ?? res.headers.get("last-modified");
        storeUpdatedAt(updatedAt);
      } catch {
        // Ignore background refresh errors
      }
    };

    const cached = readFreshProfileCache(name);
    if (cached) {
      // oxlint-disable-next-line react/set-state-in-effect -- reads the localStorage cache after mount, so SSR and first render match
      setProfileString(cached.content);
      setLastUpdated(cached.updatedAt);
      if (!cached.updatedAt) {
        void refreshUpdatedAt();
      }
      return;
    }

    fetch(`/r/${name}.json`)
      .then(async (res) => {
        const updatedAt =
          res.headers.get("x-last-updated") ?? res.headers.get("last-modified");
        // SAFETY: registry JSON shape is RegistryJson; validated via files array access, same app contract
        const data: RegistryJson = await res.json();
        return { content: data.files?.[0]?.content ?? null, updatedAt };
      })
      .then(({ content, updatedAt }) => {
        setProfileString(content);
        storeUpdatedAt(updatedAt);
        if (content) {
          try {
            const keys = profileCacheKeys(name);
            localStorage.setItem(keys.content, content);
            localStorage.setItem(keys.ts, String(Date.now()));
            if (updatedAt) {
              localStorage.setItem(keys.updatedAt, updatedAt);
            }
          } catch {
            // Ignore localStorage write errors
          }
        }
        return null;
      })
      .catch(() => setProfileString(null));
  }, [name, isPublished]);

  const formattedUpdatedAt = lastUpdated
    ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(
        new Date(lastUpdated),
      )
    : null;

  return (
    <article
      className={cn(
        "grid gap-4 py-5 first:pt-0 last:pb-0",
        media && "md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-6",
      )}
    >
      {media && (
        // key resets all carousel state (index, cache, errors) when the profile changes
        <RegistryMediaCarousel
          key={media}
          addon={media}
          accentColor={accentColor}
        />
      )}

      <div className="flex min-w-0 flex-col gap-1">
        <h4 className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </h4>
        <p className="text-xs text-muted-foreground">
          {isPublished
            ? `Last updated ${formattedUpdatedAt ?? "…"}`
            : "Not published yet"}
        </p>
        {description && (
          <p className="mt-2 text-sm text-muted-foreground italic">
            {description}
          </p>
        )}

        {isPublished && (
          <div className="mt-4 flex min-w-0 flex-col gap-2">
            <Button
              size="lg"
              className="h-9 w-fit gap-2 px-3.5 text-sm"
              disabled={!profileString}
              onClick={() => {
                if (!profileString) {
                  return;
                }
                navigator.clipboard.writeText(profileString).then(
                  () => setCopied(true),
                  () => setCopied(false),
                );
              }}
            >
              {copied ? <IconCheck /> : <IconCopy />}
              {/* Both labels share one cell, so the button keeps the wider one's width */}
              <span className="grid justify-items-center">
                <span
                  className={cn(
                    "col-start-1 row-start-1",
                    copied && "invisible",
                  )}
                >
                  Copy profile string
                </span>
                <span
                  className={cn(
                    "col-start-1 row-start-1",
                    !copied && "invisible",
                  )}
                >
                  Copied
                </span>
              </span>
            </Button>
            <code
              className="block truncate font-mono text-[0.6875rem] text-muted-foreground"
              title={profileString ?? undefined}
            >
              {profileString ?? "Loading…"}
            </code>
          </div>
        )}
      </div>
    </article>
  );
}
