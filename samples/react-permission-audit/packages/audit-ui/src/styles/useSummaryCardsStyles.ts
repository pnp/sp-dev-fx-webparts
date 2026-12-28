import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useSummaryCardsStyles(
  size: "medium" | "small" = "medium",
): Record<
  | "root"
  | "card"
  | "selected"
  | "accent"
  | "icon"
  | "body"
  | "value"
  | "label",
  string
> {
  const small = size === "small";
  return {
    root: css({
      display: "grid",
      gridTemplateColumns: small
        ? "repeat(auto-fill, minmax(148px, 1fr))"
        : "repeat(auto-fit, minmax(160px, 1fr))",
      gap: small ? tokens.spacingHorizontalS : tokens.spacingHorizontalM,
      marginBottom: small ? 0 : tokens.spacingVerticalL,
      flexShrink: 0,
    }),
    card: css({
      "&&": {
        position: "relative",
        display: "flex",
        flexDirection: small ? "row" : "column",
        alignItems: small ? "center" : "flex-start",
        justifyContent: small ? "flex-start" : undefined,
        gap: small ? tokens.spacingHorizontalM : tokens.spacingVerticalS,
        padding: small ? tokens.spacingHorizontalM : tokens.spacingHorizontalL,
        minHeight: small ? 64 : undefined,
        textAlign: "start",
        border: `1px solid ${tokens.colorNeutralStroke2}`,
        borderRadius: tokens.borderRadiusXLarge,
        backgroundColor: tokens.colorNeutralBackground1,
        boxShadow: tokens.shadow2,
        cursor: "pointer",
        overflow: "hidden",
        transitionProperty: "box-shadow, border-color, transform",
        transitionDuration: tokens.durationNormal,
        transitionTimingFunction: tokens.curveEasyEase,
      },
      "&&:hover": {
        backgroundColor: tokens.colorNeutralBackground1Hover,
        boxShadow: tokens.shadow8,
        transform: "translateY(-2px)",
      },
      "&&:focus-visible": {
        outline: `2px solid ${tokens.colorStrokeFocus2}`,
        outlineOffset: 2,
      },
    }),
    selected: css({
      "&&": {
        borderColor: tokens.colorBrandStroke1,
        backgroundColor: tokens.colorBrandBackground2,
        boxShadow: tokens.shadow4,
      },
    }),
    accent: css({
      position: "absolute",
      insetInlineStart: 0,
      top: 0,
      bottom: 0,
      width: 3,
      borderRadius: tokens.borderRadiusCircular,
    }),
    icon: css({
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 32,
      height: 32,
      borderRadius: tokens.borderRadiusMedium,
      flexShrink: 0,
      "& svg": { width: 18, height: 18 },
    }),
    body: css({
      display: "grid",
      gap: tokens.spacingVerticalXXS,
      minWidth: 0,
    }),
    value: css({
      fontSize: small ? tokens.fontSizeBase600 : tokens.fontSizeHero700,
      lineHeight: small ? tokens.lineHeightBase600 : tokens.lineHeightHero700,
      fontWeight: tokens.fontWeightSemibold,
      color: tokens.colorNeutralForeground1,
      letterSpacing: "-0.02em",
    }),
    label: css({
      color: tokens.colorNeutralForeground3,
      fontSize: tokens.fontSizeBase200,
      lineHeight: tokens.lineHeightBase200,
    }),
  };
}
