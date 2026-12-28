import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useListToolbarStyles(): Record<
  "root" | "actions" | "count" | "exportIcon",
  string
> {
  return {
    root: css({
      "&&": {
        display: "flex",
        alignItems: "center",
        gap: 8,
        width: "100%",
        minWidth: 0,
        padding: "4px 8px",
        backgroundColor: tokens.colorNeutralBackground1,
        borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
        boxShadow: "none",
        flexWrap: "nowrap",
        flexShrink: 0,
      },
    }),
    actions: css({
      marginLeft: "auto",
      display: "flex",
      alignItems: "center",
      gap: 4,
      flexShrink: 0,
    }),
    count: css({
      marginInlineStart: tokens.spacingHorizontalXS,
      flexShrink: 0,
    }),
    exportIcon: css({
      width: 20,
      height: 20,
      "button:disabled &": { opacity: 0.4 },
    }),
  };
}
