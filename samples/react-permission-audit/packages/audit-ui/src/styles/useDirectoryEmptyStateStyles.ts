import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useDirectoryEmptyStateStyles(): Record<
  "root" | "icon" | "title" | "description",
  string
> {
  return {
    root: css({
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      gap: tokens.spacingVerticalM,
      width: "100%",
      maxWidth: 384,
      textAlign: "center",
    }),
    icon: css({
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      width: 64,
      height: 64,
      flexShrink: 0,
      borderRadius: tokens.borderRadiusCircular,
      border: `1px solid ${tokens.colorBrandStroke2}`,
      backgroundColor: tokens.colorBrandBackground2,
      color: tokens.colorBrandForeground2,
      "& svg": { width: 32, height: 32 },
    }),
    title: css({
      margin: 0,
      color: tokens.colorNeutralForeground1,
    }),
    description: css({
      margin: 0,
      maxWidth: 320,
      color: tokens.colorNeutralForeground2,
    }),
  };
}
