import { clsx, type ClassValue } from "clsx";
import type { CSSProperties } from "react";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Sets the underline colour of a `variant="line"` TabsTrigger. */
export function tabAccent(color: string): CSSProperties {
  // SAFETY: --tab-accent is a CSS custom property read by TabsTrigger; React passes custom properties through unchanged
  return { "--tab-accent": color } as CSSProperties;
}
