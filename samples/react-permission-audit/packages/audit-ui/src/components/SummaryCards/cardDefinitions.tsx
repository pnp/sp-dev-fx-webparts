import * as React from "react";
import { tokens } from "@fluentui/react-components";
import {
  CheckmarkCircle20Regular,
  ErrorCircle20Regular,
  Flash20Regular,
  Info20Regular,
  Key20Regular,
  ShieldError20Regular,
  SubtractCircle20Regular,
  Warning20Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import type {
  FunctionAppStatus,
  IAuditSnapshot,
  IFunctionAppRow,
  IPermissionFilters,
  IPermissionRow,
} from "../../models/Audit";
import { EMPTY_FILTERS } from "@spfx-permission-audit/audit-core";
import type { ISummaryCard } from "../../models/Components";
import type { AuditView } from "../../models/State";
import { viewIcons, viewLabels } from "../AuditNavigation/AuditNavigation";

export const permissionCards: readonly ISummaryCard<
  IPermissionRow,
  IPermissionFilters
>[] = [
  {
    key: "all",
    label: strings.Ui.SummaryGranted,
    icon: <Key20Regular />,
    foreground: tokens.colorBrandForeground1,
    background: tokens.colorBrandBackground2,
    filter: EMPTY_FILTERS,
    count: (rows) => rows.length,
  },
  {
    key: "declared",
    label: strings.Ui.SummaryDeclared,
    icon: <CheckmarkCircle20Regular />,
    foreground: tokens.colorStatusSuccessForeground1,
    background: tokens.colorStatusSuccessBackground1,
    filter: { ...EMPTY_FILTERS, classification: ["declared"] },
    count: (rows) =>
      rows.filter((row) => row.classification === "declared").length,
  },
  {
    key: "microsoftDefault",
    label: strings.Ui.SummaryMicrosoftDefault,
    icon: <Info20Regular />,
    foreground: tokens.colorPaletteBlueForeground2,
    background: tokens.colorPaletteBlueBackground2,
    filter: { ...EMPTY_FILTERS, classification: ["microsoftDefault"] },
    count: (rows) =>
      rows.filter((row) => row.classification === "microsoftDefault").length,
  },
  {
    key: "notDeclared",
    label: strings.Ui.SummaryNotDeclared,
    icon: <Warning20Regular />,
    foreground: tokens.colorStatusWarningForeground1,
    background: tokens.colorStatusWarningBackground1,
    filter: { ...EMPTY_FILTERS, classification: ["notDeclared"] },
    count: (rows) =>
      rows.filter((row) => row.classification === "notDeclared").length,
  },
  {
    key: "highRisk",
    label: strings.Ui.SummaryHighRiskReview,
    icon: <ShieldError20Regular />,
    foreground: tokens.colorStatusDangerForeground1,
    background: tokens.colorStatusDangerBackground1,
    filter: {
      ...EMPTY_FILTERS,
      classification: ["notDeclared"],
      risk: ["high"],
    },
    count: (rows) =>
      rows.filter(
        (row) => row.classification === "notDeclared" && row.risk === "high",
      ).length,
  },
];

function countStatus(
  status: FunctionAppStatus,
): (rows: readonly IFunctionAppRow[]) => number {
  return (rows) => rows.filter((row) => row.status === status).length;
}

export const functionAppCards: readonly ISummaryCard<
  IFunctionAppRow,
  FunctionAppStatus | ""
>[] = [
  {
    key: "all",
    label: strings.Ui.SummaryFunctionApps,
    icon: <Flash20Regular />,
    foreground: tokens.colorBrandForeground1,
    background: tokens.colorBrandBackground2,
    filter: "",
    count: (rows) => rows.length,
  },
  {
    key: "ok",
    label: strings.Ui.SummaryFunctionOk,
    icon: <CheckmarkCircle20Regular />,
    foreground: tokens.colorStatusSuccessForeground1,
    background: tokens.colorStatusSuccessBackground1,
    filter: "ok",
    count: countStatus("ok"),
  },
  {
    key: "review",
    label: strings.Ui.SummaryFunctionReview,
    icon: <Warning20Regular />,
    foreground: tokens.colorStatusWarningForeground1,
    background: tokens.colorStatusWarningBackground1,
    filter: "review",
    count: countStatus("review"),
  },
  {
    key: "blocked",
    label: strings.Ui.SummaryFunctionBlocked,
    icon: <ErrorCircle20Regular />,
    foreground: tokens.colorStatusDangerForeground1,
    background: tokens.colorStatusDangerBackground1,
    filter: "blocked",
    count: countStatus("blocked"),
  },
  {
    key: "notSpfx",
    label: strings.Ui.SummaryFunctionNotSpfx,
    icon: <SubtractCircle20Regular />,
    foreground: tokens.colorNeutralForeground3,
    background: tokens.colorNeutralBackground3,
    filter: "notSpfx",
    count: countStatus("notSpfx"),
  },
];

/** Tiles that open the other audit views, counted from the snapshot. */
export const areaCards: readonly ISummaryCard<IAuditSnapshot, AuditView>[] = [
  {
    key: "applications",
    label: viewLabels.applications,
    icon: viewIcons.applications,
    foreground: tokens.colorPaletteBlueForeground2,
    background: tokens.colorPaletteBlueBackground2,
    filter: "applications",
    count: ([snapshot]) => snapshot.apps.length,
  },
  {
    key: "functions",
    label: viewLabels.functions,
    icon: viewIcons.functions,
    foreground: tokens.colorPaletteMarigoldForeground2,
    background: tokens.colorPaletteMarigoldBackground2,
    filter: "functions",
    count: ([snapshot]) => snapshot.functionApps?.apps.length ?? 0,
  },
];
