import type { IAppLayoutOptions } from "../models/Hooks";

/** CSS height for surfaces shown before the app shell can measure itself. */
export function layoutHeight(
  layout: IAppLayoutOptions | undefined,
  fallback: number | string,
): number | string {
  if (layout?.height !== undefined)
    return Math.max(layout.minHeight ?? 0, layout.height);
  if (layout?.bottomGap !== undefined)
    return `calc(100dvh - ${layout.bottomGap}px)`;
  return fallback;
}
