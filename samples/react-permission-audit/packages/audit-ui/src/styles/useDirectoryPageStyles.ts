import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useDirectoryPageStyles(
  compact = false,
): Record<
  | "heading"
  | "title"
  | "search"
  | "list"
  | "chips"
  | "chip"
  | "locked"
  | "feedback"
  | "exportProgress",
  string
> {
  return {
    heading: css({
      display: "flex",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: 8,
      alignItems: "center",
      marginBottom: 12,
      flexShrink: 0,
    }),
    title: css({
      display: "flex",
      alignItems: "center",
      gap: 8,
      "& h2": {
        fontSize: tokens.fontSizeBase500,
        lineHeight: tokens.lineHeightBase500,
      },
    }),
    search: css({
      width: "100%",
      maxWidth: 320,
      alignSelf: "center",
      marginBottom: 12,
      flexShrink: 0,
    }),
    list: css({
      display: "flex",
      flexDirection: "column",
      flex: "1 1 0",
      // Mobile first: the summary scrolls away and the list fills the view.
      // Wider layouts keep the list usable when the host is short.
      minHeight: compact ? "100%" : 240,
      minWidth: 0,
    }),
    chips: css({
      display: "flex",
      flexWrap: "wrap",
      gap: 8,
      alignItems: "center",
      margin: "8px 0",
      maxHeight: 96,
      overflowY: "auto",
      flexShrink: 0,
    }),
    chip: css({
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      backgroundColor: tokens.colorNeutralBackground2,
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      padding: "3px 8px",
      borderRadius: tokens.borderRadiusMedium,
      fontSize: tokens.fontSizeBase200,
    }),
    locked: css({
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      color: tokens.colorBrandForeground1,
    }),
    feedback: css({ margin: "12px 0" }),
    exportProgress: css({
      display: "grid",
      gap: 8,
      margin: "8px 0",
      width: "100%",
      maxWidth: 320,
      flexShrink: 0,
    }),
  };
}
