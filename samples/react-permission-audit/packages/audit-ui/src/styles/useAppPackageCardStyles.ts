import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useAppPackageCardStyles(): Record<
  | "root"
  | "header"
  | "icon"
  | "heading"
  | "title"
  | "titleLink"
  | "subtitle"
  | "action"
  | "meta"
  | "metaItem"
  | "metaLabel"
  | "metaValue"
  | "mono"
  | "badges",
  string
> {
  return {
    root: css({
      display: "grid",
      gap: tokens.spacingVerticalM,
      padding: tokens.spacingHorizontalL,
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      borderRadius: tokens.borderRadiusXLarge,
      backgroundColor: tokens.colorNeutralBackground1,
      boxShadow: tokens.shadow2,
      transitionProperty: "box-shadow, border-color, transform",
      transitionDuration: tokens.durationNormal,
      transitionTimingFunction: tokens.curveEasyEase,
      ":hover": {
        boxShadow: tokens.shadow8,
        borderColor: tokens.colorNeutralStroke1Hover,
      },
      ":focus-within": {
        borderColor: tokens.colorStrokeFocus2,
        boxShadow: `${tokens.shadow8}, 0 0 0 1px ${tokens.colorStrokeFocus2}`,
      },
    }),
    header: css({
      display: "flex",
      alignItems: "flex-start",
      gap: tokens.spacingHorizontalM,
      minWidth: 0,
    }),
    icon: css({
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
      width: 36,
      height: 36,
      borderRadius: tokens.borderRadiusMedium,
      backgroundColor: tokens.colorBrandBackground2,
      color: tokens.colorBrandForeground1,
      "& svg": { width: 20, height: 20 },
    }),
    heading: css({
      display: "grid",
      gap: tokens.spacingVerticalXXS,
      flex: "1 1 auto",
      minWidth: 0,
    }),
    title: css({
      display: "block",
      minWidth: 0,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      color: tokens.colorNeutralForeground1,
    }),
    titleLink: css({
      display: "block",
      maxWidth: "100%",
      padding: 0,
      border: "none",
      background: "none",
      font: "inherit",
      textAlign: "start",
      cursor: "pointer",
      color: tokens.colorNeutralForeground1,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      borderRadius: tokens.borderRadiusSmall,
      ":hover": { color: tokens.colorBrandForeground1 },
      ":focus-visible": {
        outline: `2px solid ${tokens.colorStrokeFocus2}`,
        outlineOffset: 2,
      },
    }),
    subtitle: css({
      display: "block",
      minWidth: 0,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      color: tokens.colorNeutralForeground3,
    }),
    action: css({
      display: "inline-flex",
      alignItems: "center",
      gap: tokens.spacingHorizontalXS,
      flexShrink: 0,
      padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
      borderRadius: tokens.borderRadiusCircular,
      color: tokens.colorBrandForeground1,
      fontSize: tokens.fontSizeBase200,
      textDecorationLine: "none",
      ":hover": {
        backgroundColor: tokens.colorBrandBackground2,
        textDecorationLine: "none",
      },
      ":focus-visible": {
        outline: `2px solid ${tokens.colorStrokeFocus2}`,
        outlineOffset: 2,
      },
    }),
    meta: css({
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
      gap: tokens.spacingHorizontalL,
      margin: 0,
      padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
      borderRadius: tokens.borderRadiusMedium,
      backgroundColor: tokens.colorNeutralBackground2,
    }),
    metaItem: css({
      display: "grid",
      gap: tokens.spacingVerticalXXS,
      minWidth: 0,
    }),
    metaLabel: css({
      color: tokens.colorNeutralForeground3,
      fontSize: tokens.fontSizeBase100,
      textTransform: "uppercase",
      letterSpacing: "0.04em",
    }),
    metaValue: css({
      margin: 0,
      color: tokens.colorNeutralForeground1,
      fontSize: tokens.fontSizeBase200,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    }),
    mono: css({
      fontFamily: tokens.fontFamilyMonospace,
      fontSize: tokens.fontSizeBase200,
    }),
    badges: css({
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: tokens.spacingHorizontalXS,
    }),
  };
}
