/** Every class, in tab order. */
export const wowClassOrder = [
  "warrior",
  "druid",
  "evoker",
  "rogue",
  "priest",
  "shaman",
] as const;

export type WowClass = (typeof wowClassOrder)[number];

export interface WowClassConfig {
  name: string;
  color: string;
}

export const wowClasses = {
  warrior: {
    name: "Warrior",
    color: "#C79C6E",
  },
  druid: {
    name: "Druid",
    color: "#FF7C0A",
  },
  evoker: {
    name: "Evoker",
    color: "#33937F",
  },
  rogue: {
    name: "Rogue",
    color: "#FFF468",
  },
  priest: {
    name: "Priest",
    color: "#FFFFFF",
  },
  shaman: {
    name: "Shaman",
    color: "#00498f",
  },
} satisfies Record<WowClass, WowClassConfig>;
