import { IconExternalLink } from "@tabler/icons-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { Header } from "@/components/layout/header";
import { MacrosList } from "@/components/registry/macros-list";
import { RegistryList } from "@/components/registry/registry-list";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { findEdition, games, wowVersions } from "@/data/profiles";
import type { Game, WowVersion } from "@/data/profiles";
import { tabAccent } from "@/lib/utils";

interface ProfilesSearch {
  game?: string;
  version?: string;
  profile?: string;
  macro?: string;
}

export const Route = createFileRoute("/profiles")({
  validateSearch: (
    search: Record<string, string | undefined>,
  ): ProfilesSearch => ({
    game: search.game,
    version: search.version,
    profile: search.profile,
    macro: search.macro,
  }),
  component: ProfilesPage,
  head: () => ({
    meta: [
      {
        title: "Profiles | Criccahub",
      },
      {
        name: "description",
        content:
          "WoW and FFXIV UI profiles registry for Details, Plater, ElvUI and more",
      },
    ],
  }),
});

// SAFETY: games is declared with exactly the Game keys
const gameKeys = Object.keys(games) as Array<Game>;
// SAFETY: wowVersions is declared with exactly the WowVersion keys
const versionKeys = Object.keys(wowVersions) as Array<WowVersion>;

const fontLinkClass =
  "whitespace-nowrap font-mono text-foreground underline decoration-muted-foreground/60 decoration-dotted underline-offset-4 hover:decoration-foreground";

function FontsNote() {
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      These profiles are tailored for{" "}
      <span className="font-semibold text-foreground">Pretendard</span> and{" "}
      <code className="text-foreground">Google Sans Code</code>. You can
      download this addon that will add them to all <code>libSharedMedia</code>
      -compatible addons:{" "}
      <a
        href="https://addons.wago.io/addons/sharedmedia-criccafonts"
        target="_blank"
        rel="noopener noreferrer"
        className={fontLinkClass}
      >
        SharedMedia_Criccafonts
        <IconExternalLink className="relative -top-0.5 ml-0.5 inline size-3" />
      </a>
      . If the fonts are not found, each addon&apos;s fallback will be used
      instead.
    </p>
  );
}

function ProfilesPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/profiles" });
  const edition = findEdition(search.game, search.version);
  const accentStyle = tabAccent(edition.accent);

  const selectGame = (game: string) => {
    void navigate({
      search: (prev) => ({
        ...prev,
        game,
        version: undefined,
        profile: undefined,
      }),
      replace: true,
      resetScroll: false,
    });
  };

  const selectVersion = (version: string) => {
    void navigate({
      search: (prev) => ({ ...prev, version }),
      replace: true,
      resetScroll: false,
    });
  };

  return (
    <div className="relative z-10">
      <Header />
      <main className="py-6 md:py-8">
        <div className="rounded-2xl bg-background/90 p-5 ring-1 ring-border backdrop-blur-xl sm:p-8">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground">
            Addon Profiles
          </h2>
          <p className="mt-2 text-muted-foreground">
            My personal addon profiles for World of Warcraft and FFXIV. Copy the
            strings directly.
          </p>

          <Tabs
            value={edition.game}
            onValueChange={selectGame}
            className="mt-6"
          >
            <TabsList variant="line">
              {gameKeys.map((game) => (
                <TabsTrigger
                  key={game}
                  value={game}
                  className="py-3 text-base font-semibold tracking-tight"
                  style={accentStyle}
                >
                  {games[game].name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {edition.version && (
            <Tabs value={edition.version} onValueChange={selectVersion}>
              <TabsList variant="line" className="border-b-0">
                {versionKeys.map((version) => (
                  <TabsTrigger
                    key={version}
                    value={version}
                    className="py-2 text-sm"
                    style={accentStyle}
                  >
                    {wowVersions[version].name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}

          <div className="mt-4 flex flex-col gap-6">
            {edition.game === "wow" && <FontsNote />}
            <RegistryList
              key={`${edition.game}-${edition.version}`}
              edition={edition}
            />
          </div>

          {edition.hasMacros && (
            <section className="mt-12 border-t border-border pt-8">
              <h3 className="text-xl font-semibold tracking-tight text-foreground">
                Macros
              </h3>
              <div className="mt-4">
                <MacrosList />
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
