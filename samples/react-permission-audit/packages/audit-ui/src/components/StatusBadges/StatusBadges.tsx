import * as React from "react";
import { Badge, type BadgeProps } from "@fluentui/react-components";
import {
  CheckmarkCircle16Regular,
  ErrorCircle16Regular,
  Info16Regular,
  Warning16Regular,
  ShieldError16Regular,
  Shield16Regular,
  People16Regular,
  PeopleTeam16Regular,
  SubtractCircle16Regular,
} from "@fluentui/react-icons";
import * as strings from "AuditUiStrings";
import type {
  Classification,
  ConsentScope,
  FunctionAppStatus,
  Risk,
  SpfxClientAccess,
} from "../../models/Audit";
import { isRunning } from "@spfx-permission-audit/audit-core";
import type {
  IClassificationBadgeProps,
  IConsentBadgeProps,
  IFunctionStateBadgeProps,
  IFunctionStatusBadgeProps,
  IRiskBadgeProps,
  ISpfxClientBadgeProps,
} from "../../models/Components";

export const classificationLabels: Record<Classification, string> = {
  declared: strings.Ui.ClassificationDeclared,
  microsoftDefault: strings.Ui.ClassificationMicrosoftDefault,
  notDeclared: strings.Ui.ClassificationNotDeclared,
};

export const riskLabels: Record<Risk, string> = {
  high: strings.Ui.RiskHigh,
  medium: strings.Ui.RiskMedium,
  low: strings.Ui.RiskLow,
};

export const consentLabels: Record<ConsentScope, string> = {
  allUsers: strings.Ui.ConsentAllUsers,
  someUsers: strings.Ui.ConsentSomeUsers,
};

export const functionStatusLabels: Record<FunctionAppStatus, string> = {
  ok: strings.Ui.FunctionStatusOk,
  review: strings.Ui.FunctionStatusReview,
  blocked: strings.Ui.FunctionStatusBlocked,
  notSpfx: strings.Ui.FunctionStatusNotSpfx,
  unreadable: strings.Ui.FunctionStatusUnreadable,
};

export const spfxClientLabels: Record<SpfxClientAccess, string> = {
  allowed: strings.Ui.SpfxClientAllowed,
  anyClient: strings.Ui.SpfxClientAnyClient,
  blocked: strings.Ui.SpfxClientBlocked,
  authOff: strings.Ui.SpfxClientAuthOff,
};

const functionStatusBadge: Record<
  FunctionAppStatus,
  { color: BadgeProps["color"]; icon: React.ReactElement }
> = {
  ok: { color: "success", icon: <CheckmarkCircle16Regular /> },
  review: { color: "warning", icon: <Warning16Regular /> },
  blocked: { color: "danger", icon: <ErrorCircle16Regular /> },
  notSpfx: { color: "subtle", icon: <SubtractCircle16Regular /> },
  unreadable: { color: "brand", icon: <Info16Regular /> },
};

const spfxClientColor: Record<SpfxClientAccess, BadgeProps["color"]> = {
  allowed: "success",
  anyClient: "warning",
  blocked: "danger",
  authOff: "subtle",
};

const classificationBadge: Record<
  Classification,
  { color: BadgeProps["color"]; icon: React.ReactElement }
> = {
  declared: { color: "success", icon: <CheckmarkCircle16Regular /> },
  microsoftDefault: { color: "brand", icon: <Info16Regular /> },
  notDeclared: { color: "warning", icon: <Warning16Regular /> },
};

const riskBadge: Record<Risk, BadgeProps["color"]> = {
  high: "danger",
  medium: "warning",
  low: "subtle",
};

export function ClassificationBadge({
  value,
}: IClassificationBadgeProps): React.ReactElement {
  const { color, icon } = classificationBadge[value];
  return (
    <Badge appearance="tint" color={color} icon={icon}>
      {classificationLabels[value]}
    </Badge>
  );
}

export function RiskBadge({ value }: IRiskBadgeProps): React.ReactElement {
  return (
    <Badge
      appearance={value === "high" ? "filled" : "tint"}
      color={riskBadge[value]}
      icon={value === "high" ? <ShieldError16Regular /> : <Shield16Regular />}
    >
      {riskLabels[value]}
    </Badge>
  );
}

export function ConsentBadge({
  value,
  userCount,
}: IConsentBadgeProps): React.ReactElement {
  return (
    <Badge
      appearance="outline"
      color={value === "allUsers" ? "brand" : "informative"}
      icon={
        value === "allUsers" ? <PeopleTeam16Regular /> : <People16Regular />
      }
    >
      {value === "allUsers"
        ? consentLabels.allUsers
        : strings.Ui.ConsentUsersCount.replace("{0}", String(userCount))}
    </Badge>
  );
}

export function FunctionStatusBadge({
  value,
}: IFunctionStatusBadgeProps): React.ReactElement {
  const { color, icon } = functionStatusBadge[value];
  return (
    <Badge appearance="tint" color={color} icon={icon}>
      {functionStatusLabels[value]}
    </Badge>
  );
}

export function SpfxClientBadge({
  value,
}: ISpfxClientBadgeProps): React.ReactElement {
  return (
    <Badge appearance="outline" color={spfxClientColor[value]}>
      {spfxClientLabels[value]}
    </Badge>
  );
}

/** Azure reports the state in English ("Running", "Stopped"). */
export function FunctionStateBadge({
  state,
}: IFunctionStateBadgeProps): React.ReactElement {
  return (
    <Badge
      appearance="tint"
      color={isRunning(state) ? "success" : "subtle"}
      size="small"
    >
      {state || "—"}
    </Badge>
  );
}
