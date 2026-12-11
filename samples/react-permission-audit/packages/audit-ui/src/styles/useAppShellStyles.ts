import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";
import type { IAppLayoutOptions } from "../models/Hooks";

export function useAppShellStyles(
  height?: number,
  layout: IAppLayoutOptions = {},
): Record<
  | "root"
  | "header"
  | "cardHeader"
  | "mark"
  | "workspace"
  | "content"
  | "toggle",
  string
> {
  // Mobile first: wider containers add spacing unless the mobile layout is forced.
  const wide = (
    styles: Record<string, string | number>,
  ): Record<string, Record<string, string | number>> =>
    layout.compact ? {} : { "@container spa-shell (min-width: 768px)": styles };
  return {
    root: css({
      display: "flex",
      width: "100%",
      minWidth: 0,
      minHeight: layout.minHeight ?? 400,
      height: height ?? "calc(100dvh - 32px)",
      color: tokens.colorNeutralForeground1,
      containerType: "inline-size",
      containerName: "spa-shell",
      backgroundColor: tokens.colorNeutralBackground1,
      borderRadius: tokens.borderRadiusLarge,
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      overflow: "hidden",
      fontFamily: tokens.fontFamilyBase,
      "&, & *": { boxSizing: "border-box" },
      "& h1, & h2": { margin: 0 },
    }),
    // When the title and the status don't fit side by side, the status wraps
    // to a second line below the title instead of squeezing the subtitle.
    header: css({
      display: "flex",
      flexWrap: "wrap",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
      padding: "8px 12px",
      flexShrink: 0,
      borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
      ...wide({ padding: "12px 20px", gap: 12 }),
    }),
    cardHeader: css({ flex: "1 1 auto", minWidth: 0 }),
    mark: css({
      width: 32,
      height: 32,
      borderRadius: tokens.borderRadiusMedium,
      backgroundColor: tokens.colorBrandBackground,
      color: tokens.colorNeutralForegroundOnBrand,
      display: "grid",
      placeItems: "center",
      fontWeight: 700,
      flexShrink: 0,
    }),
    workspace: css({
      display: "flex",
      flexDirection: "column",
      flex: "1 1 0",
      minWidth: 0,
      minHeight: 0,
    }),
    content: css({
      display: "flex",
      flexDirection: "column",
      flex: "1 1 0",
      minWidth: 0,
      minHeight: 0,
      padding: 12,
      // Stacked content scrolls when it doesn't fit, for example on phones.
      overflowX: "hidden",
      overflowY: "auto",
      ...wide({ padding: 20 }),
    }),
    toggle: css({
      "&&": { width: 44, minWidth: 44, height: 44, padding: 0, flexShrink: 0 },
    }),
  };
}
