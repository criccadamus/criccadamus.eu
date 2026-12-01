export {};

declare module "react" {
  /** CSS custom properties, such as `--tab-accent`, in `style` objects. */
  interface CSSProperties {
    [property: `--${string}`]: string | undefined;
  }
}
