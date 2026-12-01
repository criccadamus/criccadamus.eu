export type Addon =
  | "details"
  | "plater"
  | "elvui"
  | "weakauras"
  | "edit-mode"
  | "kagerou";

export interface AddonConfig {
  name: string;
  color: string;
}

export const addons = {
  elvui: { name: "ElvUI", color: "#3b82f6" },
  details: { name: "Details!", color: "#f97316" },
  plater: { name: "Plater", color: "#a855f7" },
  weakauras: { name: "WeakAuras", color: "#ef4444" },
  "edit-mode": { name: "Edit Mode", color: "#10b981" },
  kagerou: { name: "Kagerou", color: "#5ab0e0" },
} satisfies Record<Addon, AddonConfig>;
