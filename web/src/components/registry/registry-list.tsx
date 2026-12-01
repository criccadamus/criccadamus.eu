import {
  IconDownload,
  IconExternalLink,
  IconInfoCircle,
} from "@tabler/icons-react";
import { useNavigate, useSearch } from "@tanstack/react-router";

import { RegistryItemCard } from "@/components/registry/registry-item-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AddonNote, AddonProfiles, Edition } from "@/data/profiles";
import { addons } from "@/lib/addons";
import { tabAccent } from "@/lib/utils";

const noteIcons = {
  info: IconInfoCircle,
  download: IconDownload,
} as const;

function AddonNotes({ notes }: { notes: Array<AddonNote> }) {
  return (
    <div className="grid gap-3 border-l-2 border-border py-1 pl-4 text-sm">
      {notes.map((note) => {
        const Icon = noteIcons[note.icon ?? "info"];
        return (
          <div key={note.title} className="flex gap-2.5">
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 text-muted-foreground">
              <p className="font-medium text-foreground">{note.title}</p>
              <p>
                {note.description}{" "}
                {note.link && (
                  <a
                    href={note.link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whitespace-nowrap text-foreground underline decoration-muted-foreground/60 decoration-dotted underline-offset-4 hover:decoration-foreground"
                  >
                    {note.link.text}
                    <IconExternalLink className="relative -top-0.5 ml-1 inline size-3.5 text-muted-foreground" />
                  </a>
                )}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AddonPanel({ entry }: { entry: AddonProfiles }) {
  return (
    <div className="flex flex-col gap-5 pt-5">
      {entry.notes && <AddonNotes notes={entry.notes} />}
      <div className="divide-y divide-border">
        {entry.profiles.map((profile) => (
          <RegistryItemCard
            key={profile.name}
            profile={profile}
            accentColor={addons[entry.addon].color}
          />
        ))}
      </div>
    </div>
  );
}

export function RegistryList({ edition }: { edition: Edition }) {
  const search = useSearch({ from: "/profiles" });
  const navigate = useNavigate({ from: "/profiles" });
  const activeAddon =
    edition.addons.find((entry) => entry.addon === search.profile)?.addon ??
    edition.addons[0].addon;

  if (edition.addons.length === 1) {
    return <AddonPanel entry={edition.addons[0]} />;
  }

  return (
    <Tabs
      value={activeAddon}
      onValueChange={(value: string) => {
        void navigate({
          search: (prev) => ({ ...prev, profile: value }),
          replace: true,
          resetScroll: false,
        });
      }}
    >
      <TabsList
        variant="line"
        className="scrollbar-hidden max-w-full overflow-x-auto"
      >
        {edition.addons.map((entry) => {
          const addon = addons[entry.addon];
          return (
            <TabsTrigger
              key={entry.addon}
              value={entry.addon}
              className="py-2.5 text-sm"
              style={tabAccent(addon.color)}
            >
              <span
                className="size-1.5 rounded-[2px]"
                style={{ backgroundColor: addon.color }}
              />
              {addon.name}
            </TabsTrigger>
          );
        })}
      </TabsList>
      {edition.addons.map((entry) => (
        <TabsContent key={entry.addon} value={entry.addon} className="text-sm">
          <AddonPanel entry={entry} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
