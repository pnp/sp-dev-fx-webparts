import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";
import type { IAppLayoutOptions } from "../models/Hooks";

export function useAuditOverviewStyles(
  layout?: IAppLayoutOptions,
): Record<
  | "root"
  | "header"
  | "mark"
  | "headerText"
  | "muted"
  | "body"
  | "section"
  | "sectionTitle"
  | "details"
  | "detailsHeader"
  | "detailsBody"
  | "matches"
  | "match"
  | "matchIcon"
  | "matchText"
  | "matchBadges"
  | "footer"
  | "hint"
  | "action"
  | "skeleton",
  string
> {
  const ellipsis = {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  } as const;
  return {
    root: css({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacingVerticalL,
      width: "100%",
      minWidth: 0,
      minHeight: layout?.minHeight ?? layout?.height,
      padding: tokens.spacingHorizontalL,
      color: tokens.colorNeutralForeground1,
      backgroundColor: tokens.colorNeutralBackground1,
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      borderRadius: tokens.borderRadiusLarge,
      fontFamily: tokens.fontFamilyBase,
      containerType: "inline-size",
      containerName: "spa-overview",
      "&, & *": { boxSizing: "border-box" },
      "& h1, & h2, & h3": { margin: 0 },
    }),
    header: css({
      display: "flex",
      alignItems: "center",
      gap: tokens.spacingHorizontalM,
      minWidth: 0,
    }),
    mark: css({
      display: "grid",
      placeItems: "center",
      width: 36,
      height: 36,
      flexShrink: 0,
      borderRadius: tokens.borderRadiusMedium,
      backgroundColor: tokens.colorBrandBackground,
      color: tokens.colorNeutralForegroundOnBrand,
    }),
    headerText: css({
      display: "grid",
      flex: "1 1 0",
      minWidth: 0,
      "& > *": ellipsis,
    }),
    muted: css({ color: tokens.colorNeutralForeground3 }),
    body: css({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacingVerticalL,
      flex: "1 1 auto",
      minWidth: 0,
    }),
    section: css({
      display: "grid",
      gap: tokens.spacingVerticalS,
      minWidth: 0,
    }),
    sectionTitle: css({ color: tokens.colorNeutralForeground2 }),
    details: css({
      minWidth: 0,
      overflow: "hidden",
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      borderRadius: tokens.borderRadiusXLarge,
      backgroundColor: tokens.colorNeutralBackground2,
    }),
    detailsHeader: css({
      padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
      borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
      backgroundColor: tokens.colorNeutralBackground1,
      backgroundImage: `linear-gradient(120deg, ${tokens.colorBrandBackground2}, ${tokens.colorNeutralBackground1} 75%)`,
    }),
    detailsBody: css({ padding: tokens.spacingHorizontalM, minWidth: 0 }),
    matches: css({
      display: "grid",
      gap: tokens.spacingVerticalS,
      margin: 0,
      padding: 0,
      listStyle: "none",
    }),
    match: css({
      "&&": {
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-start",
        gap: tokens.spacingHorizontalM,
        width: "100%",
        minHeight: 64,
        padding: tokens.spacingHorizontalM,
        textAlign: "start",
        fontWeight: tokens.fontWeightRegular,
        border: `1px solid ${tokens.colorNeutralStroke2}`,
        borderRadius: tokens.borderRadiusXLarge,
        backgroundColor: tokens.colorNeutralBackground1,
        boxShadow: tokens.shadow2,
      },
      "&&:hover": {
        backgroundColor: tokens.colorNeutralBackground1Hover,
        boxShadow: tokens.shadow8,
      },
    }),
    matchIcon: css({
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 32,
      height: 32,
      flexShrink: 0,
      borderRadius: tokens.borderRadiusMedium,
      color: tokens.colorBrandForeground1,
      backgroundColor: tokens.colorBrandBackground2,
    }),
    matchText: css({
      display: "grid",
      gap: 2,
      flex: "1 1 0",
      minWidth: 0,
      "& > span:not(:last-child)": ellipsis,
    }),
    matchBadges: css({
      display: "flex",
      flexWrap: "wrap",
      gap: tokens.spacingHorizontalXS,
    }),
    footer: css({
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: tokens.spacingHorizontalS,
      marginTop: "auto",
      paddingTop: tokens.spacingVerticalM,
      borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    }),
    hint: css({
      flex: "1 1 200px",
      minWidth: 0,
      color: tokens.colorNeutralForeground3,
    }),
    // Mobile first: the main action spans the card until there's room beside the hint.
    action: css({
      "&&": { width: "100%" },
      "@container spa-overview (min-width: 480px)": {
        "&&": { width: "auto" },
      },
    }),
    skeleton: css({
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(148px, 1fr))",
      gap: tokens.spacingHorizontalS,
    }),
  };
}
