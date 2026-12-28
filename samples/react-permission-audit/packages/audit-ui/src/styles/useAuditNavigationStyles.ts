import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useAuditNavigationStyles(): Record<
  "root" | "header" | "body" | "item" | "label" | "toggle" | "count" | "footer",
  string
> {
  return {
    root: css({
      "&&": {
        width: 232,
        maxWidth: "calc(100vw - 32px)",
        height: "100%",
        flexShrink: 0,
        backgroundColor: tokens.colorNeutralBackground2,
        borderRight: `1px solid ${tokens.colorNeutralStroke2}`,
      },
    }),
    header: css({
      "&&": {
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        padding: "12px 8px",
        flexShrink: 0,
      },
    }),
    body: css({ "&&": { padding: "8px", minHeight: 0, overflowY: "auto" } }),
    item: css({
      "&&": {
        backgroundColor: tokens.colorNeutralBackground2,
        "&:hover": { backgroundColor: tokens.colorNeutralBackground2Hover },
        "&:active": { backgroundColor: tokens.colorNeutralBackground2Pressed },
      },
    }),
    label: css({
      fontSize: tokens.fontSizeBase100,
      letterSpacing: 1.1,
      textTransform: "uppercase",
      color: tokens.colorNeutralForeground3,
    }),
    toggle: css({ "&&": { width: 44, minWidth: 44, height: 44, padding: 0 } }),
    count: css({ marginInlineStart: "auto", flexShrink: 0 }),
    footer: css({
      "&&": {
        display: "grid",
        gap: 4,
        padding: "12px 16px",
        borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
        color: tokens.colorNeutralForeground3,
        fontSize: tokens.fontSizeBase200,
      },
    }),
  };
}
