import type { Addon } from "@/lib/addons";

export interface Profile {
  name: string;
  title: string;
  description?: string;
  /** R2 folder of the profile's screenshots, `<edition>/<addon>` such as `wow-retail/elvui`. */
  media?: string;
}

export interface AddonNoteLink {
  text: string;
  url: string;
}

export interface AddonNote {
  title: string;
  description: string;
  icon?: "info" | "download";
  link?: AddonNoteLink;
}

export interface AddonProfiles {
  addon: Addon;
  notes?: Array<AddonNote>;
  profiles: Array<Profile>;
}

/** Every game, in tab order. */
export const gameOrder = ["wow", "ffxiv"] as const;
export type Game = (typeof gameOrder)[number];

/** Every WoW version, in tab order. */
export const wowVersionOrder = ["retail", "forever"] as const;
export type WowVersion = (typeof wowVersionOrder)[number];

export interface Edition {
  game: Game;
  version?: WowVersion;
  /** Underline colour of the game and version tabs. */
  accent: string;
  /** At least one addon: the first is the default tab. */
  addons: [AddonProfiles, ...Array<AddonProfiles>];
  hasMacros?: boolean;
}

export const games = {
  wow: { name: "World of Warcraft" },
  ffxiv: { name: "FFXIV" },
} satisfies Record<Game, { name: string }>;

export const wowVersions = {
  retail: { name: "Retail" },
  forever: { name: "Forever" },
} satisfies Record<WowVersion, { name: string }>;

// At least one edition: the first is the default.
export const editions: [Edition, ...Array<Edition>] = [
  {
    game: "wow",
    version: "retail",
    accent: "#8b6cff",
    hasMacros: true,
    addons: [
      {
        addon: "edit-mode",
        notes: [
          {
            title: "Extend the Cooldown Manager",
            description:
              "ElvUI is not flexible enough, so we use this for better customization.",
            icon: "download",
            link: {
              text: "SenseiClassResourceBar on Wago",
              url: "https://addons.wago.io/addons/sensei-class-resource-bar",
            },
          },
          {
            title: "More QoL for you",
            description:
              "GOATed addon with so many knobs and options. You should try it!",
            icon: "download",
            link: {
              text: "Plumber on Wago",
              url: "https://addons.wago.io/addons/plumber",
            },
          },
        ],
        profiles: [
          {
            name: "retail-edit-mode-profile",
            title: "Edit Mode Layout",
            description: '"the skeleton of the thing"',
            media: "wow-retail/edit-mode",
          },
        ],
      },
      {
        addon: "details",
        profiles: [
          {
            name: "retail-details-profile",
            title: "Details! Profile",
            description: '"honestly: just use the native damage meter"',
            media: "wow-retail/details",
          },
        ],
      },
      {
        addon: "plater",
        profiles: [
          {
            name: "retail-plater-profile",
            title: "Plater Profile",
            description: '"don\'t bother with the native nameplates lmao"',
            media: "wow-retail/plater",
          },
        ],
      },
      {
        addon: "elvui",
        notes: [
          {
            title: "Tweaks required",
            description:
              "This profile requires ElvUI WindTools to be complete and for icons, text and fonts to be properly shown.",
            icon: "download",
            link: {
              text: "ElvUI WindTools on Wago",
              url: "https://addons.wago.io/addons/elvui-windtools",
            },
          },
          {
            title: "Heads up!",
            description:
              "This profile does not include raid or party frame configuration. Use it alongside the native raid frames.",
            icon: "info",
          },
        ],
        profiles: [
          {
            name: "retail-elvui-profile",
            title: "ElvUI Profile",
            description:
              '"3-expansion-old profile. honed and perfected (maybe)"',
            media: "wow-retail/elvui",
          },
        ],
      },
    ],
  },
  {
    game: "wow",
    version: "forever",
    accent: "#d9a648",
    addons: [
      {
        addon: "edit-mode",
        profiles: [
          { name: "forever-edit-mode-profile", title: "Edit Mode Layout" },
        ],
      },
      {
        addon: "details",
        profiles: [
          { name: "forever-details-profile", title: "Details! Profile" },
        ],
      },
      {
        addon: "plater",
        profiles: [{ name: "forever-plater-profile", title: "Plater Profile" }],
      },
      {
        addon: "elvui",
        profiles: [{ name: "forever-elvui-profile", title: "ElvUI Profile" }],
      },
    ],
  },
  {
    game: "ffxiv",
    accent: "#5ab0e0",
    addons: [
      {
        addon: "kagerou",
        profiles: [{ name: "kagerou-profile", title: "Kagerou Profile" }],
      },
    ],
  },
];

export function findEdition(game?: string, version?: string): Edition {
  const inGame = editions.filter((edition) => edition.game === game);
  return (
    inGame.find((edition) => edition.version === version) ??
    inGame[0] ??
    editions[0]
  );
}

export const allProfiles = editions.flatMap((edition) =>
  edition.addons.flatMap((entry) => entry.profiles),
);

export const mediaPrefixes = new Set(
  allProfiles.flatMap((profile) => (profile.media ? [profile.media] : [])),
);
