import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useFieldControlStyles(): Record<
  "field" | "control" | "disabledInput" | "circular" | "listbox",
  string
> {
  return {
    field: css({ minWidth: 0, width: "100%" }),
    control: css({
      minWidth: 0,
      width: "100%",
      boxSizing: "border-box",
    }),
    disabledInput: css({
      "&& input:disabled": {
        color: tokens.colorNeutralForeground1,
        WebkitTextFillColor: tokens.colorNeutralForeground1,
        opacity: 1,
      },
      "@media (forced-colors: active)": {
        "&& input:disabled": { WebkitTextFillColor: "GrayText" },
      },
    }),
    circular: css({
      "&&": {
        border: `1px solid ${tokens.colorNeutralStroke2}`,
        borderRadius: tokens.borderRadiusCircular,
        backgroundColor: tokens.colorNeutralBackground1,
        paddingInline: tokens.spacingHorizontalM,
        boxShadow: "none",
      },
      "&&::after": { display: "none" },
      "&&:hover": { borderColor: tokens.colorBrandStroke1 },
      "&&:focus-within": {
        borderColor: tokens.colorBrandStroke1,
        boxShadow: `0 0 0 2px ${tokens.colorBrandBackground2}`,
      },
      "&&[aria-disabled='true'], &&:has(input:disabled)": {
        borderColor: tokens.colorNeutralStrokeDisabled,
        backgroundColor: tokens.colorNeutralBackgroundDisabled,
        boxShadow: "none",
      },
      "@media (forced-colors: active)": {
        "&&:focus-within": {
          outline: "2px solid Highlight",
          outlineOffset: 2,
        },
      },
    }),
    listbox: css({
      maxHeight: 300,
      overflowY: "auto",
      scrollbarWidth: "thin",
      scrollbarColor: `${tokens.colorBrandForeground1} ${tokens.colorNeutralBackground1}`,
    }),
  };
}
