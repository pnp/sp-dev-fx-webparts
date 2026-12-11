import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useWorkspaceStyles(): Record<
  | "headerMeta"
  | "muted"
  | "feedback"
  | "issues"
  | "heading"
  | "headingIcon"
  | "headingTitle",
  string
> {
  return {
    headerMeta: css({
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexShrink: 0,
    }),
    muted: css({ color: tokens.colorNeutralForeground3 }),
    feedback: css({ marginBottom: 12, flexShrink: 0 }),
    issues: css({
      margin: "8px 0 0",
      paddingInlineStart: 20,
      maxHeight: 160,
      overflowY: "auto",
      fontSize: tokens.fontSizeBase200,
    }),
    heading: css({
      display: "flex",
      alignItems: "center",
      gap: 8,
      marginBottom: 12,
      flexShrink: 0,
    }),
    headingIcon: css({
      display: "inline-flex",
      color: tokens.colorBrandForeground1,
      "& svg": { width: 24, height: 24 },
    }),
    headingTitle: css({
      "&&": {
        margin: 0,
        fontSize: tokens.fontSizeBase500,
        lineHeight: tokens.lineHeightBase500,
      },
    }),
  };
}
