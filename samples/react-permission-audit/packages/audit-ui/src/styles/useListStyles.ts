import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useListStyles(): Record<
  "root" | "cell" | "truncate" | "muted",
  string
> {
  return {
    root: css({
      flex: "1 1 0",
      minHeight: 0,
      overflow: "hidden",
      width: "100%",
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      borderRadius: tokens.borderRadiusMedium,
    }),
    cell: css({ minWidth: 0 }),
    truncate: css({
      display: "block",
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    }),
    muted: css({ color: tokens.colorNeutralForeground3 }),
  };
}
