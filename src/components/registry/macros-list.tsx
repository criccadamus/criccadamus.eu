import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { MacroCard } from "@/components/registry/macro-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { tabAccent } from "@/lib/utils";
import { wowClasses, type WowClass } from "@/lib/wow-classes";

interface Macro {
  name: string;
  spec?: string;
  macro: string;
}

function MacroCardSkeleton() {
  return (
    <div className="flex min-w-0 animate-pulse flex-col gap-3 rounded-lg bg-muted/50 p-4 ring-1 ring-border">
      <div className="h-3 w-3/5 rounded bg-muted" />
      <div className="h-2.5 w-2/5 rounded bg-muted" />
      <div className="mt-1 h-14 rounded bg-muted" />
    </div>
  );
}

function isWowClass(value: string): value is WowClass {
  return value in wowClasses;
}

export function MacrosList() {
  // SAFETY: wowClasses is defined with WowClass keys; Object.keys returns those exact keys at runtime
  const classOrder = Object.keys(wowClasses) as WowClass[];
  // SAFETY: /profiles search is validated to { macro?: string, profile?: string }; shape trusted from validateSearch
  const search = useSearch({ from: "/profiles" });
  const navigate = useNavigate({ from: "/profiles" });
  const initialClass =
    search.macro !== undefined &&
    isWowClass(search.macro) &&
    wowClasses[search.macro]
      ? search.macro
      : classOrder[0];
  const [activeClass, setActiveClass] = useState<WowClass>(initialClass);

  const handleClassChange = (value: string) => {
    if (!isWowClass(value)) {
      return;
    }
    const classKey = value;
    setActiveClass(classKey);
    void navigate({
      search: (prev) => ({ ...prev, macro: classKey }),
      replace: true,
      resetScroll: false,
    });
  };
  // SAFETY: empty record is valid initial cache before any class loads
  const [macrosByClass, setMacrosByClass] = useState<Record<WowClass, Macro[]>>(
    // SAFETY: empty record is valid initial cache before any class loads; entries populated on demand
    {} as Record<WowClass, Macro[]>,
  );
  // SAFETY: empty record is valid initial cache before any class loads
  const [updatedAtByClass, setUpdatedAtByClass] = useState<
    Record<WowClass, string | null>
  >(
    // SAFETY: empty record is valid initial cache before any class loads; entries populated on demand
    {} as Record<WowClass, string | null>,
  );
  const [isLoading, setIsLoading] = useState(false);
  const tabsRootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tabsList = tabsRootRef.current?.querySelector<HTMLElement>(
      "[data-slot='tabs-list']",
    );
    if (tabsList) {
      tabsList.scrollLeft = 0;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadingTimeout: ReturnType<typeof setTimeout> | null = null;
    // Macros exist for Retail only; Forever gets its own `forever-<class>` sets.
    const macroName = `retail-${activeClass}`;
    const cacheKey = `registry:macros:v3:${macroName}`;
    const cacheTsKey = `${cacheKey}:ts`;
    const cacheUpdatedAtKey = `${cacheKey}:updatedAt`;
    const cacheTtlMs = 5 * 60 * 1000;
    const minSkeletonMs = 300;

    const storeUpdatedAt = (updatedAt: string | null) => {
      if (!updatedAt) {
        return;
      }
      setUpdatedAtByClass((prev) => ({ ...prev, [activeClass]: updatedAt }));
      localStorage.setItem(cacheUpdatedAtKey, updatedAt);
    };

    const refreshMetadata = async () => {
      try {
        const res = await fetch(`/macros/${macroName}/json`, {
          cache: "no-store",
        });
        const updatedAt =
          res.headers.get("x-last-updated") ?? res.headers.get("last-modified");
        storeUpdatedAt(updatedAt);
      } catch {
        // Ignore background refresh errors
      }
    };

    const applyClassState = (macros: Macro[], updatedAt: string | null) => {
      if (!cancelled) {
        setMacrosByClass((prev) => ({ ...prev, [activeClass]: macros }));
        setUpdatedAtByClass((prev) => ({ ...prev, [activeClass]: updatedAt }));
      }
    };

    const readCache = () => {
      try {
        const cached = localStorage.getItem(cacheKey);
        const cachedAt = Number(localStorage.getItem(cacheTsKey));
        if (
          !cached ||
          !Number.isFinite(cachedAt) ||
          Date.now() - cachedAt >= cacheTtlMs
        ) {
          return null;
        }

        const cachedMacros: unknown = JSON.parse(cached);
        if (!Array.isArray(cachedMacros)) {
          return null;
        }

        return {
          // SAFETY: cached JSON was previously stringified Macro[]; Array.isArray check passed, shape trusted from same app
          macros: cachedMacros as Macro[],
          updatedAt: localStorage.getItem(cacheUpdatedAtKey),
        };
      } catch {
        return null;
      }
    };

    const writeCache = (macros: Macro[], updatedAt: string | null) => {
      try {
        localStorage.setItem(cacheKey, JSON.stringify(macros));
        localStorage.setItem(cacheTsKey, String(Date.now()));
        if (updatedAt) {
          localStorage.setItem(cacheUpdatedAtKey, updatedAt);
        }
      } catch {
        // Ignore localStorage write errors
      }
    };

    const fetchMacrosFromNetwork = async () => {
      try {
        const response = await fetch(`/macros/${macroName}/json`);
        const updatedAt =
          response.headers.get("x-last-updated") ??
          response.headers.get("last-modified");
        const data: unknown = await response.json();
        // SAFETY: response JSON is expected to be Macro[]; Array.isArray confirms array, elements validated by MacroCard rendering
        const macros = Array.isArray(data) ? (data as Macro[]) : [];
        return { macros, updatedAt };
      } catch {
        return { macros: null, updatedAt: null };
      }
    };

    const finishLoading = (loadingStartedAt: number) => {
      if (cancelled) {
        return;
      }

      const elapsed = Date.now() - loadingStartedAt;
      const remaining = Math.max(0, minSkeletonMs - elapsed);
      if (remaining > 0) {
        loadingTimeout = setTimeout(() => {
          if (!cancelled) {
            setIsLoading(false);
          }
        }, remaining);
      } else {
        setIsLoading(false);
      }
    };

    const loadMacros = async () => {
      const cached = readCache();
      if (cached) {
        applyClassState(cached.macros, cached.updatedAt);
        if (!cached.updatedAt) {
          void refreshMetadata();
        }
        return;
      }

      const loadingStartedAt = Date.now();
      setIsLoading(true);
      const result = await fetchMacrosFromNetwork();
      if (result.macros) {
        applyClassState(result.macros, result.updatedAt);
        if (result.macros.length > 0) {
          writeCache(result.macros, result.updatedAt);
        }
      } else if (!cancelled) {
        setMacrosByClass((prev) => ({ ...prev, [activeClass]: [] }));
      }

      finishLoading(loadingStartedAt);
    };

    void loadMacros();

    return () => {
      cancelled = true;
      if (loadingTimeout) {
        clearTimeout(loadingTimeout);
      }
    };
  }, [activeClass]);

  return (
    <div ref={tabsRootRef}>
      <Tabs value={activeClass} onValueChange={handleClassChange}>
        <TabsList
          variant="line"
          className="scrollbar-hidden max-w-full overflow-x-auto"
        >
          {classOrder.map((classKey) => {
            const classConfig = wowClasses[classKey];
            return (
              <TabsTrigger
                key={classKey}
                value={classKey}
                className="py-2.5 text-sm"
                style={tabAccent(classConfig.color)}
              >
                <span
                  className="size-1.5 rounded-[2px] ring-1 ring-foreground/15"
                  style={{ backgroundColor: classConfig.color }}
                />
                {classConfig.name}
              </TabsTrigger>
            );
          })}
        </TabsList>
        {classOrder.map((classKey) => {
          const macros = macrosByClass[classKey];
          const updatedAt = updatedAtByClass[classKey];
          const formattedUpdatedAt = updatedAt
            ? new Intl.DateTimeFormat("en-US", {
                dateStyle: "medium",
              }).format(new Date(updatedAt))
            : null;
          return (
            <TabsContent key={classKey} value={classKey}>
              <p className="mt-4 text-xs text-muted-foreground">
                Last updated {formattedUpdatedAt ?? "…"}
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {macros?.map((macro) => (
                  <MacroCard
                    key={macro.name}
                    name={macro.name}
                    spec={macro.spec}
                    macro={macro.macro}
                  />
                ))}
                {!macros && isLoading && (
                  <>
                    {Array.from({ length: 4 }).map((_, index) => (
                      <MacroCardSkeleton
                        key={`${classKey}-skeleton-${index}`}
                      />
                    ))}
                  </>
                )}
                {macros && macros.length === 0 && !isLoading && (
                  <div className="text-sm text-muted-foreground">
                    No macros found.
                  </div>
                )}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
