import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";
import type { IAppLayoutOptions } from "../models/Hooks";
import { layoutHeight } from "../utils/layoutHeight";

export function useWorkspaceStateCardStyles(
  denied: boolean,
  layout?: IAppLayoutOptions,
): Record<
  | "page"
  | "card"
  | "icon"
  | "introduction"
  | "status"
  | "muted"
  | "account"
  | "accountName"
  | "guidance"
  | "details"
  | "summary"
  | "reason"
  | "footer",
  string
> {
  return {
    page: css({
      display: "grid",
      gridTemplateColumns: "minmax(0, 1fr)",
      placeItems: "center",
      minWidth: 0,
      minHeight: layoutHeight(layout, 480),
      padding: "32px 16px",
      backgroundColor: tokens.colorNeutralBackground2,
      containerType: "inline-size",
      containerName: "spa-access",
      "&, & *": { boxSizing: "border-box" },
    }),
    card: css({
      "&&": {
        width: "100%",
        maxWidth: 560,
        minWidth: 0,
        padding: 24,
        gap: 24,
        borderRadius: tokens.borderRadiusXLarge,
        boxShadow: tokens.shadow8,
        "@container spa-access (min-width: 600px)": { padding: 32 },
      },
    }),
    icon: css({
      display: "grid",
      placeItems: "center",
      width: 52,
      height: 52,
      borderRadius: tokens.borderRadiusLarge,
      color: denied
        ? tokens.colorBrandForeground1
        : tokens.colorStatusDangerForeground1,
      backgroundColor: denied
        ? tokens.colorBrandBackground2
        : tokens.colorStatusDangerBackground1,
    }),
    introduction: css({
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      gap: 12,
      "& h2": { margin: 0 },
    }),
    status: css({
      "&&": {
        maxWidth: "100%",
        whiteSpace: "normal",
        height: "auto",
        minHeight: 20,
      },
    }),
    muted: css({ color: tokens.colorNeutralForeground2 }),
    account: css({
      display: "flex",
      flexDirection: "column",
      gap: 4,
      padding: "12px 16px",
      backgroundColor: tokens.colorNeutralBackground2,
      borderRadius: tokens.borderRadiusMedium,
    }),
    accountName: css({ overflowWrap: "anywhere" }),
    guidance: css({ display: "flex", flexDirection: "column", gap: 8 }),
    details: css({
      borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
      paddingTop: 16,
    }),
    summary: css({
      cursor: "pointer",
      color: tokens.colorBrandForegroundLink,
      borderRadius: tokens.borderRadiusSmall,
      padding: "10px 0",
      "&:focus-visible": {
        outline: `2px solid ${tokens.colorStrokeFocus2}`,
        outlineOffset: 4,
      },
    }),
    reason: css({
      margin: "8px 0 0",
      color: tokens.colorNeutralForeground2,
      overflowWrap: "anywhere",
    }),
    footer: css({
      "&&": {
        display: "flex",
        alignItems: "flex-start",
        flexDirection: "column",
        gap: 12,
      },
    }),
  };
}
