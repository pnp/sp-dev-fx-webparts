import { css } from "@emotion/css";
import { tokens } from "@fluentui/react-components";

export function useShowErrorStyles(): Record<
  "root" | "icon" | "message",
  string
> {
  return {
    root: css({
      alignItems: "center",
      gap: tokens.spacingVerticalM,
      padding: tokens.spacingVerticalXXL,
      textAlign: "center",
      backgroundColor: tokens.colorNeutralBackground1,
      border: `1px solid ${tokens.colorNeutralStroke2}`,
      boxShadow: "none",
    }),
    icon: css({
      display: "inline-flex",
      padding: tokens.spacingHorizontalS,
      borderRadius: tokens.borderRadiusCircular,
      backgroundColor: tokens.colorStatusDangerBackground1,
      color: tokens.colorStatusDangerForeground1,
      "& svg": { width: 32, height: 32 },
    }),
    message: css({ color: tokens.colorNeutralForeground2 }),
  };
}
