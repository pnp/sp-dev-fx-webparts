import type {
  FunctionAppStatus,
  IAppPackage,
  IFunctionAppRow,
  IPermissionRow,
  IRequestedPermission,
  Risk,
} from "./Audit";

export type AuditQueryIntent =
  | "permissionUsage"
  | "permissionDetails"
  | "highRiskPermissions"
  | "unrequestedPermissions"
  | "pendingPermissions"
  | "appPermissions"
  | "functionAppAudit"
  | "auditSummary";

export interface IAuditQuery {
  intent: AuditQueryIntent;
  permission?: string;
  resource?: string;
  applicationName?: string;
  applicationId?: string;
  risk?: Risk;
  deploymentStatus?: "deployed" | "notDeployed";
  functionAppStatus?: FunctionAppStatus;
  includeFunctionApps?: boolean;
}

export interface IAuditCoverage {
  status: "complete" | "partial";
  catalogCount: number;
  readableCatalogCount: number;
  scannedAppCount: number;
  azureScanStatus: "complete" | "partial" | "disabled";
}

export interface IAuditResultMetadata {
  title: string;
  summary: string;
  loadedAt: string;
  warnings: readonly string[];
  coverage: IAuditCoverage;
}

export interface IApplicationAudit {
  app: IAppPackage;
  requestedPermissions: readonly IRequestedPermission[];
  pendingPermissions: readonly IRequestedPermission[];
}

export interface IPermissionQueryResult extends IAuditResultMetadata {
  kind: "permissions";
  intent:
    | "permissionUsage"
    | "permissionDetails"
    | "highRiskPermissions"
    | "unrequestedPermissions";
  permissions: readonly IPermissionRow[];
  applications: readonly IAppPackage[];
}

export interface IApplicationQueryResult extends IAuditResultMetadata {
  kind: "applications";
  intent: "pendingPermissions" | "appPermissions";
  applications: readonly IApplicationAudit[];
}

export interface IFunctionAppQueryResult extends IAuditResultMetadata {
  kind: "functionApps";
  intent: "functionAppAudit";
  functionApps: readonly IFunctionAppRow[];
}

export interface IAuditSummaryResult extends IAuditResultMetadata {
  kind: "summary";
  intent: "auditSummary";
  counts: {
    grantedPermissions: number;
    highRiskPermissions: number;
    unrequestedPermissions: number;
    scannedApplications: number;
    deployedApplications: number;
    pendingApplications: number;
    blockingFunctionApps: number;
  };
}

export type IAuditQueryResult =
  | IPermissionQueryResult
  | IApplicationQueryResult
  | IFunctionAppQueryResult
  | IAuditSummaryResult;
