import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useSearchControlStyles(): Record<"icon" | "input", string> {
  return {
    icon: css({
      display: "flex",
      alignItems: "center",
      flexShrink: 0,
      color: tokens.colorNeutralForeground3,
    }),
    input: css({
      "&::-webkit-search-decoration, &::-webkit-search-cancel-button": {
        display: "none",
      },
    }),
  };
}
