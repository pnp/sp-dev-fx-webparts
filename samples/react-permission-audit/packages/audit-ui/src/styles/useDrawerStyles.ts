import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useDrawerStyles(): Record<
  | "drawer"
  | "header"
  | "title"
  | "titleIcon"
  | "titleText"
  | "context"
  | "body"
  | "sections"
  | "section"
  | "sectionHeader"
  | "sectionTitle"
  | "sectionBody"
  | "attributes"
  | "attribute"
  | "wide"
  | "attributeLabel"
  | "attributeValue"
  | "mono"
  | "appList"
  | "appItem"
  | "appHeader"
  | "appMeta"
  | "cardList"
  | "footer"
  | "link",
  string
> {
  return {
    drawer: css({
      "&&": {
        width: "min(640px, 100vw)",
        maxWidth: "100vw",
        backgroundColor: tokens.colorNeutralBackground2,
      },
    }),
    header: css({
      padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalXXL}`,
      borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
      backgroundColor: tokens.colorNeutralBackground1,
      backgroundImage: `linear-gradient(120deg, ${tokens.colorBrandBackground2}, ${tokens.colorNeutralBackground1} 75%)`,
    }),
    title: css({
      display: "flex",
      alignItems: "center",
      gap: tokens.spacingHorizontalM,
      minWidth: 0,
    }),
    titleIcon: css({
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 40,
      height: 40,
      flexShrink: 0,
      borderRadius: tokens.borderRadiusLarge,
      backgroundColor: tokens.colorBrandBackground2,
      color: tokens.colorBrandForeground1,
      "& svg": { width: 24, height: 24 },
    }),
    titleText: css({
      display: "grid",
      minWidth: 0,
      "& > *": {
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
      },
    }),
    context: css({
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: tokens.spacingHorizontalS,
      marginInlineStart: 52,
      marginTop: tokens.spacingVerticalS,
    }),
    body: css({ padding: tokens.spacingHorizontalL, minWidth: 0 }),
    sections: css({
      display: "flex",
      flexDirection: "column",
      gap: tokens.spacingVerticalM,
    }),
    section: css({
      minWidth: 0,
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      borderRadius: tokens.borderRadiusLarge,
      backgroundColor: tokens.colorNeutralBackground1,
      overflow: "hidden",
    }),
    sectionHeader: css({
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: tokens.spacingHorizontalM,
      padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
      color: tokens.colorNeutralForeground3,
    }),
    sectionTitle: css({ margin: 0, color: tokens.colorNeutralForeground1 }),
    sectionBody: css({
      padding: `0 ${tokens.spacingHorizontalL} ${tokens.spacingVerticalL}`,
      display: "grid",
      gap: tokens.spacingVerticalM,
    }),
    attributes: css({
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      columnGap: tokens.spacingHorizontalXXL,
      rowGap: tokens.spacingVerticalM,
      margin: 0,
      "@media (max-width: 600px)": { gridTemplateColumns: "minmax(0, 1fr)" },
    }),
    attribute: css({ minWidth: 0, display: "grid", gap: 2 }),
    wide: css({ gridColumn: "1 / -1" }),
    attributeLabel: css({
      color: tokens.colorNeutralForeground3,
      fontSize: tokens.fontSizeBase200,
    }),
    attributeValue: css({
      margin: 0,
      color: tokens.colorNeutralForeground1,
      overflowWrap: "anywhere",
    }),
    mono: css({
      fontFamily: tokens.fontFamilyMonospace,
      fontSize: tokens.fontSizeBase200,
    }),
    appList: css({
      listStyle: "none",
      margin: 0,
      padding: 0,
      display: "grid",
      gap: tokens.spacingVerticalS,
    }),
    appItem: css({
      display: "grid",
      gap: tokens.spacingVerticalXS,
      padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalM}`,
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      borderRadius: tokens.borderRadiusMedium,
      backgroundColor: tokens.colorNeutralBackground1,
    }),
    appHeader: css({
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: tokens.spacingHorizontalS,
      minWidth: 0,
    }),
    appMeta: css({
      display: "flex",
      flexWrap: "wrap",
      alignItems: "center",
      gap: tokens.spacingHorizontalS,
      color: tokens.colorNeutralForeground3,
    }),
    cardList: css({
      display: "grid",
      gap: tokens.spacingVerticalM,
    }),
    footer: css({
      justifyContent: "space-between",
      alignItems: "center",
      gap: tokens.spacingHorizontalM,
      padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalXXL}`,
      borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
      backgroundColor: tokens.colorNeutralBackground1,
      color: tokens.colorNeutralForeground3,
    }),
    link: css({
      display: "inline-flex",
      alignItems: "center",
      gap: tokens.spacingHorizontalXS,
      flexShrink: 0,
    }),
  };
}
