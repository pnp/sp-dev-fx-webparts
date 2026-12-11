import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";
import type { IAppLayoutOptions } from "../models/Hooks";
import { layoutHeight } from "../utils/layoutHeight";

export function useLoadingSkeletonStyles(
  layout?: IAppLayoutOptions,
): Record<
  | "root"
  | "sidebar"
  | "workspace"
  | "header"
  | "heading"
  | "search"
  | "previewRow"
  | "pendingGrid",
  string
> {
  return {
    root: css({
      display: "flex",
      width: "100%",
      minWidth: 0,
      minHeight: layout?.minHeight ?? 360,
      height: layoutHeight(layout, "calc(100dvh - 32px)"),
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      borderRadius: tokens.borderRadiusLarge,
      backgroundColor: tokens.colorNeutralBackground1,
      overflow: "hidden",
      containerType: "inline-size",
      containerName: "spa-loading",
      "&, & *": { boxSizing: "border-box" },
    }),
    sidebar: css({
      display: "none",
      width: 232,
      flexShrink: 0,
      padding: "24px 16px",
      gap: 24,
      backgroundColor: tokens.colorNeutralBackground2,
      borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
      ...(layout?.compact
        ? {}
        : {
            "@container spa-loading (min-width: 768px)": {
              display: "flex",
              flexDirection: "column",
            },
          }),
    }),
    workspace: css({
      display: "flex",
      flexDirection: "column",
      gap: 24,
      padding: 20,
      minWidth: 0,
      flex: "1 1 0",
      overflow: "hidden",
    }),
    header: css({
      display: "flex",
      alignItems: "center",
      gap: 16,
      minHeight: 44,
    }),
    heading: css({ display: "grid", gap: 8, flex: "1 1 0", maxWidth: 320 }),
    search: css({ maxWidth: 360, width: "100%" }),
    previewRow: css({
      display: "flex",
      alignItems: "center",
      gap: 24,
      height: 48,
      borderBottom: `1px solid ${tokens.colorNeutralStroke3}`,
    }),
    pendingGrid: css({
      flex: "1 1 0",
      minHeight: 0,
      overflow: "hidden",
      padding: 16,
    }),
  };
}
