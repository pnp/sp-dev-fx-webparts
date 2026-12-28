import type {
  IAppPackage,
  IAuditSnapshot,
  IFunctionAppRow,
  IPermissionRow,
  IRequestedPermission,
} from "../models/Audit";
import type {
  IApplicationAudit,
  IApplicationQueryResult,
  IAuditCoverage,
  IAuditQuery,
  IAuditQueryResult,
  IAuditResultMetadata,
  IFunctionAppQueryResult,
  IPermissionQueryResult,
} from "../models/AuditQuery";
import { getRequestedPermissions, permissionKey } from "../utils/permissions";

export class AuditQueryError extends Error {
  public constructor(message: string) {
    super(message);
    this.name = "AuditQueryError";
  }
}

const normalize = (value: string): string => value.trim().toLowerCase();

function contains(left: string, right: string): boolean {
  return normalize(left).includes(normalize(right));
}

function byPermission(
  left: IPermissionRow,
  right: IPermissionRow,
): number {
  return (
    left.resource.localeCompare(right.resource) ||
    left.scope.localeCompare(right.scope)
  );
}

function byApp(left: IAppPackage, right: IAppPackage): number {
  return (
    left.title.localeCompare(right.title) ||
    left.version.localeCompare(right.version)
  );
}

function byFunctionApp(
  left: IFunctionAppRow,
  right: IFunctionAppRow,
): number {
  return (
    left.name.localeCompare(right.name) ||
    left.resourceGroup.localeCompare(right.resourceGroup)
  );
}

function metadata(
  snapshot: IAuditSnapshot,
  title: string,
  summary: string,
): IAuditResultMetadata {
  const readableCatalogCount = snapshot.catalogs.filter(
    (catalog) => !catalog.error,
  ).length;
  const azureScanStatus =
    snapshot.functionApps === undefined
      ? "disabled"
      : snapshot.functionApps.error
        ? "partial"
        : "complete";
  return {
    title,
    summary,
    loadedAt: snapshot.loadedAt.toISOString(),
    warnings: [...snapshot.issues].sort(),
    coverage: {
      status:
        readableCatalogCount === snapshot.catalogs.length &&
        azureScanStatus !== "partial"
          ? "complete"
          : "partial",
      catalogCount: snapshot.catalogs.length,
      readableCatalogCount,
      scannedAppCount: snapshot.apps.length,
      azureScanStatus,
    },
  };
}

function matchesPermission(
  row: IPermissionRow,
  query: IAuditQuery,
): boolean {
  if (
    query.permission &&
    !contains(row.scope, query.permission) &&
    !row.scopeDisplayName?.toLowerCase().includes(normalize(query.permission))
  )
    return false;
  if (
    query.resource &&
    !contains(row.resource, query.resource) &&
    !contains(row.resourceAppId, query.resource) &&
    !row.resourceAliases.some((alias) => contains(alias, query.resource!))
  )
    return false;
  if (query.risk && row.risk !== query.risk) return false;
  if (
    query.deploymentStatus === "deployed" &&
    row.deployedAppCount === 0
  )
    return false;
  if (
    query.deploymentStatus === "notDeployed" &&
    (row.apps.length === 0 || row.deployedAppCount > 0)
  )
    return false;
  return true;
}

function toApplicationAudit(
  snapshot: IAuditSnapshot,
  app: IAppPackage,
): IApplicationAudit {
  const requestedPermissions = getRequestedPermissions(
    app,
    snapshot.permissions,
  );
  return {
    app,
    requestedPermissions,
    pendingPermissions: requestedPermissions.filter(
      (permission) => !permission.granted,
    ),
  };
}

function permissionResult(
  snapshot: IAuditSnapshot,
  query: IAuditQuery,
  permissions: readonly IPermissionRow[],
  title: string,
  summary: string,
): IPermissionQueryResult {
  const apps = new Map(
    permissions
      .flatMap((permission) => permission.apps)
      .map((app) => [app.key, app]),
  );
  return {
    ...metadata(snapshot, title, summary),
    kind: "permissions",
    intent: query.intent as IPermissionQueryResult["intent"],
    permissions: [...permissions].sort(byPermission),
    applications: Array.from(apps.values()).sort(byApp),
  };
}

export function runAuditQuery(
  snapshot: IAuditSnapshot,
  query: IAuditQuery,
): IAuditQueryResult {
  if (!query || !query.intent) throw new AuditQueryError("An audit intent is required.");

  switch (query.intent) {
    case "permissionUsage": {
      if (!query.permission && !query.resource)
        throw new AuditQueryError(
          "Permission usage requires a permission or resource.",
        );
      const permissions = snapshot.permissions.filter(
        (row) => matchesPermission(row, query) && row.apps.length > 0,
      );
      return permissionResult(
        snapshot,
        query,
        permissions,
        "SPFx applications using the permission",
        `${permissions.length} matching granted permission${permissions.length === 1 ? "" : "s"} found.`,
      );
    }
    case "permissionDetails": {
      const permissions = snapshot.permissions.filter((row) =>
        matchesPermission(row, query),
      );
      return permissionResult(
        snapshot,
        query,
        permissions,
        query.permission || query.resource
          ? "Permission details"
          : "All permissions granted to SPFx",
        `${permissions.length} granted permission${permissions.length === 1 ? "" : "s"} matched.`,
      );
    }
    case "highRiskPermissions": {
      const risk = query.risk ?? "high";
      const permissions = snapshot.permissions.filter(
        (row) => row.risk === risk && matchesPermission(row, { ...query, risk }),
      );
      return permissionResult(
        snapshot,
        query,
        permissions,
        `${risk[0].toUpperCase()}${risk.slice(1)}-risk permissions`,
        `${permissions.length} ${risk}-risk delegated grant${permissions.length === 1 ? "" : "s"} found.`,
      );
    }
    case "unrequestedPermissions": {
      const permissions = snapshot.permissions.filter(
        (row) =>
          row.classification === "notDeclared" &&
          matchesPermission(row, query),
      );
      const result = permissionResult(
        snapshot,
        query,
        permissions,
        "Permissions not requested by scanned packages",
        `${permissions.length} grant${permissions.length === 1 ? "" : "s"} not declared by any scanned SPFx package.`,
      );
      return {
        ...result,
        warnings: [
          ...result.warnings,
          "A grant not requested by a scanned package is not proven to be unused.",
        ].sort(),
      };
    }
    case "pendingPermissions":
    case "appPermissions": {
      const applications = snapshot.apps
        .filter(
          (app) =>
            (!query.applicationId ||
              contains(app.productId, query.applicationId)) &&
            (!query.applicationName ||
              contains(app.title, query.applicationName) ||
              contains(app.fileName, query.applicationName)) &&
            (!query.deploymentStatus ||
              (query.deploymentStatus === "deployed"
                ? app.deployed
                : !app.deployed)),
        )
        .map((app) => toApplicationAudit(snapshot, app))
        .filter(
          (result) =>
            query.intent !== "pendingPermissions" ||
            result.pendingPermissions.length > 0,
        )
        .sort((left, right) => byApp(left.app, right.app));
      return {
        ...metadata(
          snapshot,
          query.intent === "pendingPermissions"
            ? "Applications with pending permissions"
            : "Application permissions",
          `${applications.length} matching application${applications.length === 1 ? "" : "s"} found.`,
        ),
        kind: "applications",
        intent: query.intent,
        applications,
      };
    }
    case "functionAppAudit": {
      if (snapshot.functionApps === undefined)
        return {
          ...metadata(
            snapshot,
            "Function App audit",
            "The Azure Function App scan is disabled for this audit.",
          ),
          kind: "functionApps",
          intent: query.intent,
          functionApps: [],
        };
      const functionApps = snapshot.functionApps.apps
        .filter(
          (app) =>
            (!query.applicationName ||
              contains(app.name, query.applicationName)) &&
            (!query.resource ||
              app.apis.some((api) =>
                contains(api.displayName, query.resource!),
              )) &&
            (!query.functionAppStatus ||
              app.status === query.functionAppStatus),
        )
        .sort(byFunctionApp);
      return {
        ...metadata(
          snapshot,
          "Function App audit",
          `${functionApps.length} matching Function App${functionApps.length === 1 ? "" : "s"} found.`,
        ),
        kind: "functionApps",
        intent: query.intent,
        functionApps,
      };
    }
    case "auditSummary": {
      const applicationAudits = snapshot.apps.map((app) =>
        toApplicationAudit(snapshot, app),
      );
      return {
        ...metadata(
          snapshot,
          "SPFx permission audit summary",
          "Summary of the delegated grants and scanned SPFx packages in the authorized audit scope.",
        ),
        kind: "summary",
        intent: query.intent,
        counts: {
          grantedPermissions: snapshot.permissions.length,
          highRiskPermissions: snapshot.permissions.filter(
            (permission) => permission.risk === "high",
          ).length,
          unrequestedPermissions: snapshot.permissions.filter(
            (permission) => permission.classification === "notDeclared",
          ).length,
          scannedApplications: snapshot.apps.length,
          deployedApplications: snapshot.apps.filter((app) => app.deployed)
            .length,
          pendingApplications: applicationAudits.filter(
            (application) => application.pendingPermissions.length > 0,
          ).length,
          blockingFunctionApps:
            snapshot.functionApps?.apps.filter(
              (functionApp) => functionApp.status === "blocked",
            ).length ?? 0,
        },
      };
    }
  }
}

export function permissionMatchesQuery(
  row: IPermissionRow,
  query: IAuditQuery,
): boolean {
  return matchesPermission(row, query);
}

export function requestedPermissionKey(
  permission: IRequestedPermission,
): string {
  return permissionKey(permission.resource, permission.scope);
}
