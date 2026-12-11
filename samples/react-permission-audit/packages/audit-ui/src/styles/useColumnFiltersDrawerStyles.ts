import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useColumnFiltersDrawerStyles(): Record<
  | "drawer"
  | "body"
  | "scope"
  | "block"
  | "blockHeader"
  | "footer"
  | "title"
  | "muted",
  string
> {
  return {
    drawer: css({ "&&": { width: "min(440px, 100vw)", maxWidth: "100vw" } }),
    body: css({ display: "flex", flexDirection: "column", gap: 20 }),
    scope: css({
      backgroundColor: tokens.colorBrandBackground2,
      borderRadius: tokens.borderRadiusMedium,
      padding: 14,
      display: "grid",
      gap: 8,
    }),
    block: css({
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      borderRadius: tokens.borderRadiusMedium,
      padding: 16,
      display: "grid",
      gap: 12,
    }),
    blockHeader: css({
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      color: tokens.colorNeutralForeground3,
    }),
    footer: css({ justifyContent: "flex-end", flexWrap: "wrap" }),
    title: css({ display: "inline-flex", alignItems: "center", gap: 8 }),
    muted: css({ color: tokens.colorNeutralForeground3 }),
  };
}
